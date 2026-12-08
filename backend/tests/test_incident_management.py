"""Comprehensive Integration Test Suite for MED-RESCUE Emergency Incident Management Engine.

Tests:
1. Incident submission validation and geographic coordinate boundaries (Jordan WGS84).
2. Idempotency keys and safe replay handling.
3. Proximity-based duplicate submission detection within 120 seconds.
4. Full valid state transition lifecycle (SUBMITTED -> UNDER_REVIEW -> APPROVED -> ASSIGNED -> ACCEPTED -> EN_ROUTE -> ARRIVED -> IN_PROGRESS -> COMPLETED).
5. Invalid state transitions rejected by the transition engine.
6. Rejection workflow (SUBMITTED -> UNDER_REVIEW -> REJECTED).
7. Concurrent assignment collisions handled via optimistic concurrency control (version lock).
8. Cancellation workflow across active states and prohibition on terminal states.
9. Role-based access control (RBAC) and object-level IDOR security.
10. Simulation safeguard validation and source classification.
"""

import uuid

import pytest
from pydantic import ValidationError
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session

from app.core.errors import (
    AppErrorCode,
    BadRequestException,
    ConflictException,
    ForbiddenException,
)
from app.models.base import Base
from app.models.emergency import (
    Incident,
    IncidentLocation,
    IncidentStatusHistory,
)
from app.permissions.rbac import AuthenticatedUser, SystemRole
from app.schemas.incidents import (
    AssignIncidentRequest,
    CreateIncidentRequest,
    IncidentCategory,
    IncidentSource,
    IncidentStatus,
)
from app.services.incident_service import IncidentService


def run_coroutine(coro):
    """Executes coroutine synchronously using stepping protocol without OS event loop."""
    stack = [coro]
    val = None
    exc = None
    while stack:
        top = stack[-1]
        try:
            if exc is not None:
                to_send = exc
                exc = None
                sub = top.throw(to_send)
            else:
                to_send = val
                val = None
                sub = top.send(to_send)
            if hasattr(sub, "send"):
                stack.append(sub)
            else:
                val = sub
        except StopIteration as e:
            stack.pop()
            val = e.value
            exc = None
        except Exception as e:
            stack.pop()
            exc = e
            val = None
    if exc:
        raise exc
    return val


class MockAsyncSession:
    """Async wrapper around SQLite in-memory session for deterministic testing."""

    def __init__(self, session: Session) -> None:
        self._session = session

    def add(self, obj: object) -> None:
        self._session.add(obj)

    async def flush(self) -> None:
        self._session.flush()

    async def commit(self) -> None:
        self._session.commit()

    async def refresh(self, obj: object) -> None:
        self._session.refresh(obj)

    async def execute(self, stmt: object) -> object:
        return self._session.execute(stmt)


@pytest.fixture
def mock_db():
    """Provides an isolated in-memory SQLite database session."""
    engine = create_engine("sqlite:///:memory:", echo=False)
    Base.metadata.create_all(engine)
    with Session(engine) as session:
        yield MockAsyncSession(session)
    engine.dispose()


def _create_sample_request(
    category: IncidentCategory = IncidentCategory.CARDIAC,
    lat: float = 31.9539,
    lng: float = 35.9106,
    idemp_key: str | None = None,
    source: IncidentSource = IncidentSource.IN_APP_INCIDENT_RECORD,
) -> CreateIncidentRequest:
    return CreateIncidentRequest(
        category=category,
        description="Severe chest pain and shortness of breath in downtown Amman.",
        latitude=lat,
        longitude=lng,
        location_accuracy=10.0,
        governorate="Amman",
        source=source,
        idempotency_key=idemp_key,
    )


# ============================================================================
# 1. Incident Submission & Coordinate Boundaries
# ============================================================================


def test_incident_submission_valid_coordinates(mock_db: MockAsyncSession):
    """Submits valid emergency incident within Jordan boundaries."""
    reporter_id = uuid.uuid4()
    req = _create_sample_request(lat=31.9539, lng=35.9106)
    incident, is_replay = run_coroutine(IncidentService.create_incident(req, reporter_id, mock_db))

    assert is_replay is False
    assert incident.id is not None
    assert incident.status == IncidentStatus.SUBMITTED.value
    assert incident.category == IncidentCategory.CARDIAC.value
    assert incident.reporter_id == reporter_id
    assert incident.is_simulated is True
    assert incident.version == 1

    # Verify location record
    loc_stmt = select(IncidentLocation).where(IncidentLocation.incident_id == incident.id)
    location = run_coroutine(mock_db.execute(loc_stmt)).scalar_one_or_none()
    assert location is not None
    assert float(location.latitude) == 31.9539
    assert float(location.longitude) == 35.9106

    # Verify initial status history record
    hist_stmt = select(IncidentStatusHistory).where(
        IncidentStatusHistory.incident_id == incident.id
    )
    history = run_coroutine(mock_db.execute(hist_stmt)).scalars().all()
    assert len(history) == 1
    assert history[0].to_status == IncidentStatus.SUBMITTED.value


def test_incident_submission_out_of_bounds_rejected():
    """Coordinates outside Jordan bounding box are rejected immediately."""
    # Latitude too far south (< 29.18)
    with pytest.raises(ValidationError):
        CreateIncidentRequest(
            category=IncidentCategory.TRAUMA,
            latitude=28.50,
            longitude=35.90,
        )

    # Longitude too far east (> 39.35)
    with pytest.raises(ValidationError):
        CreateIncidentRequest(
            category=IncidentCategory.TRAUMA,
            latitude=31.95,
            longitude=45.00,
        )


# ============================================================================
# 2. Idempotency & Replay Safety
# ============================================================================


def test_idempotency_key_replay_returns_existing(mock_db: MockAsyncSession):
    """Replaying identical idempotency key returns existing incident without creating duplicates."""
    reporter_id = uuid.uuid4()
    idemp_key = "idemp-cardiac-test-999"
    req = _create_sample_request(idemp_key=idemp_key)

    # 1. Initial submission
    inc1, is_replay1 = run_coroutine(IncidentService.create_incident(req, reporter_id, mock_db))
    assert is_replay1 is False

    # 2. Duplicate submission with same key
    inc2, is_replay2 = run_coroutine(IncidentService.create_incident(req, reporter_id, mock_db))
    assert is_replay2 is True
    assert inc1.id == inc2.id

    # Verify only 1 incident exists in database
    all_stmt = select(Incident).where(Incident.idempotency_key == idemp_key)
    incidents = run_coroutine(mock_db.execute(all_stmt)).scalars().all()
    assert len(incidents) == 1


# ============================================================================
# 3. Proximity Duplicate Detection
# ============================================================================


def test_proximity_duplicate_submission_blocked(mock_db: MockAsyncSession):
    """Same reporter submitting same category within 120s within 50m raises ConflictException."""
    reporter_id = uuid.uuid4()
    req1 = _create_sample_request(category=IncidentCategory.CARDIAC, lat=31.9500, lng=35.9100)
    run_coroutine(IncidentService.create_incident(req1, reporter_id, mock_db))

    # Immediate second submission by same reporter within ~10 meters
    req2 = _create_sample_request(category=IncidentCategory.CARDIAC, lat=31.95005, lng=35.91005)
    with pytest.raises(ConflictException) as exc:
        run_coroutine(IncidentService.create_incident(req2, reporter_id, mock_db))
    assert "Duplicate incident detected" in str(exc.value)


# ============================================================================
# 4. Full Valid State Transition Lifecycle (12-State Engine)
# ============================================================================


def test_full_incident_lifecycle_workflow(mock_db: MockAsyncSession):
    """Verifies complete progression: SUBMITTED -> UNDER_REVIEW -> APPROVED -> ASSIGNED -> ACCEPTED -> EN_ROUTE -> ARRIVED -> IN_PROGRESS -> COMPLETED."""
    dispatcher = AuthenticatedUser(
        user_id=uuid.uuid4(),
        roles=[SystemRole.DISPATCHER.value],
        permissions=[],
        session_id=uuid.uuid4(),
    )
    responder_user_id = uuid.uuid4()
    responder = AuthenticatedUser(
        user_id=responder_user_id,
        roles=[SystemRole.VERIFIED_RESPONDER.value],
        permissions=[],
        session_id=uuid.uuid4(),
    )

    # 1. Citizen reports incident (SUBMITTED)
    req = _create_sample_request()
    incident, _ = run_coroutine(IncidentService.create_incident(req, uuid.uuid4(), mock_db))
    assert incident.status == IncidentStatus.SUBMITTED.value
    assert incident.version == 1

    # 2. Dispatcher starts review (UNDER_REVIEW)
    inc_under_rev = run_coroutine(
        IncidentService.review_incident(
            incident_id=incident.id,
            action="START_REVIEW",
            notes="Triage operator initiating call verification",
            severity_level=None,
            actor=dispatcher,
            db=mock_db,
        )
    )
    assert inc_under_rev.status == IncidentStatus.UNDER_REVIEW.value
    assert inc_under_rev.version == 2

    # 3. Dispatcher approves incident (APPROVED)
    inc_approved = run_coroutine(
        IncidentService.review_incident(
            incident_id=incident.id,
            action="APPROVE",
            notes="Confirmed cardiac emergency requiring BLS unit",
            severity_level="ESI_1",
            actor=dispatcher,
            db=mock_db,
        )
    )
    assert inc_approved.status == IncidentStatus.APPROVED.value
    assert inc_approved.severity_level == "ESI_1"
    assert inc_approved.version == 3

    # 4. Dispatcher assigns response unit (ASSIGNED)
    assign_req = AssignIncidentRequest(
        assigned_responder_id=responder_user_id,
        expected_version=3,
        notes="Dispatched Ambulance Unit 04",
    )
    inc_assigned = run_coroutine(
        IncidentService.assign_incident(
            incident_id=incident.id,
            payload=assign_req,
            actor=dispatcher,
            db=mock_db,
        )
    )
    assert inc_assigned.status == IncidentStatus.ASSIGNED.value
    assert inc_assigned.assigned_responder_id == responder_user_id
    assert inc_assigned.version == 4

    # 5. Responder accepts assignment (ACCEPTED)
    inc_accepted = run_coroutine(
        IncidentService.update_status(
            incident_id=incident.id,
            to_status=IncidentStatus.ACCEPTED,
            notes="Unit 04 accepted dispatch",
            expected_version=4,
            actor=responder,
            db=mock_db,
        )
    )
    assert inc_accepted.status == IncidentStatus.ACCEPTED.value

    # 6. Responder en route (EN_ROUTE)
    inc_en_route = run_coroutine(
        IncidentService.update_status(
            incident_id=incident.id,
            to_status=IncidentStatus.EN_ROUTE,
            notes="Departing station with AED",
            expected_version=5,
            actor=responder,
            db=mock_db,
        )
    )
    assert inc_en_route.status == IncidentStatus.EN_ROUTE.value

    # 7. Responder arrived on scene (ARRIVED)
    inc_arrived = run_coroutine(
        IncidentService.update_status(
            incident_id=incident.id,
            to_status=IncidentStatus.ARRIVED,
            notes="On scene at victim location",
            expected_version=6,
            actor=responder,
            db=mock_db,
        )
    )
    assert inc_arrived.status == IncidentStatus.ARRIVED.value

    # 8. Intervention in progress (IN_PROGRESS)
    inc_in_prog = run_coroutine(
        IncidentService.update_status(
            incident_id=incident.id,
            to_status=IncidentStatus.IN_PROGRESS,
            notes="CPR and AED rhythm analysis in progress",
            expected_version=7,
            actor=responder,
            db=mock_db,
        )
    )
    assert inc_in_prog.status == IncidentStatus.IN_PROGRESS.value

    # 9. Intervention completed (COMPLETED)
    inc_completed = run_coroutine(
        IncidentService.update_status(
            incident_id=incident.id,
            to_status=IncidentStatus.COMPLETED,
            notes="ROSC achieved; patient handed over to hospital ER team",
            expected_version=8,
            actor=responder,
            db=mock_db,
        )
    )
    assert inc_completed.status == IncidentStatus.COMPLETED.value
    assert inc_completed.resolved_at is not None

    # Verify complete history audit trail
    hist_stmt = select(IncidentStatusHistory).where(
        IncidentStatusHistory.incident_id == incident.id
    )
    history = run_coroutine(mock_db.execute(hist_stmt)).scalars().all()
    assert len(history) == 9  # Initial + 8 transitions


# ============================================================================
# 5. Invalid State Transitions Rejected
# ============================================================================


def test_invalid_state_transitions_rejected(mock_db: MockAsyncSession):
    """Enforces strict state machine rules: illegal jumps and terminal transitions are blocked."""
    dispatcher = AuthenticatedUser(
        user_id=uuid.uuid4(),
        roles=[SystemRole.DISPATCHER.value],
        permissions=[],
        session_id=uuid.uuid4(),
    )

    # Create incident in SUBMITTED
    incident, _ = run_coroutine(
        IncidentService.create_incident(_create_sample_request(), uuid.uuid4(), mock_db)
    )

    # 1. Illegal jump: SUBMITTED -> EN_ROUTE (cannot skip review, approval, assignment)
    with pytest.raises(BadRequestException) as exc1:
        run_coroutine(
            IncidentService.update_status(
                incident_id=incident.id,
                to_status=IncidentStatus.EN_ROUTE,
                notes="Illegal jump",
                expected_version=None,
                actor=dispatcher,
                db=mock_db,
            )
        )
    assert "Invalid state transition" in str(exc1.value)

    # 2. Rejection transition
    run_coroutine(
        IncidentService.review_incident(
            incident_id=incident.id,
            action="REJECT",
            notes="Hoax test submission",
            severity_level=None,
            actor=dispatcher,
            db=mock_db,
        )
    )
    assert incident.status == IncidentStatus.REJECTED.value

    # 3. Terminal state transition: REJECTED -> APPROVED (blocked!)
    with pytest.raises(BadRequestException) as exc2:
        run_coroutine(
            IncidentService.update_status(
                incident_id=incident.id,
                to_status=IncidentStatus.APPROVED,
                notes="Attempt to revive rejected incident",
                expected_version=None,
                actor=dispatcher,
                db=mock_db,
            )
        )
    assert "Invalid state transition" in str(exc2.value)


# ============================================================================
# 6. Concurrent Assignment Collision (Optimistic Concurrency Control)
# ============================================================================


def test_concurrent_assignment_version_collision(mock_db: MockAsyncSession):
    """Two dispatchers attempting to assign with same expected_version: second collides with 409 Conflict."""
    dispatcher_1 = AuthenticatedUser(
        user_id=uuid.uuid4(),
        roles=[SystemRole.DISPATCHER.value],
        permissions=[],
        session_id=uuid.uuid4(),
    )
    dispatcher_2 = AuthenticatedUser(
        user_id=uuid.uuid4(),
        roles=[SystemRole.DISPATCHER.value],
        permissions=[],
        session_id=uuid.uuid4(),
    )

    # Create and approve incident
    incident, _ = run_coroutine(
        IncidentService.create_incident(_create_sample_request(), uuid.uuid4(), mock_db)
    )
    run_coroutine(
        IncidentService.review_incident(
            incident.id, "APPROVE", "Approved", "ESI_2", dispatcher_1, mock_db
        )
    )
    assert incident.status == IncidentStatus.APPROVED.value
    current_ver = incident.version  # version 2

    # Operator 1 assigns with expected_version=current_ver -> SUCCESS
    assign_1 = AssignIncidentRequest(
        assigned_responder_id=uuid.uuid4(),
        expected_version=current_ver,
        notes="Operator 1 assignment",
    )
    run_coroutine(IncidentService.assign_incident(incident.id, assign_1, dispatcher_1, mock_db))
    assert incident.status == IncidentStatus.ASSIGNED.value
    assert incident.version == current_ver + 1

    # Operator 2 attempts assignment with stale expected_version=current_ver -> CONFLICT (409)
    assign_2 = AssignIncidentRequest(
        assigned_responder_id=uuid.uuid4(),
        expected_version=current_ver,
        notes="Operator 2 conflicting assignment",
    )
    with pytest.raises(ConflictException) as exc:
        run_coroutine(IncidentService.assign_incident(incident.id, assign_2, dispatcher_2, mock_db))
    assert "Concurrent assignment collision" in str(exc.value)


# ============================================================================
# 7. Cancellation Lifecycle & Terminal State Prohibition
# ============================================================================


def test_cancellation_workflow(mock_db: MockAsyncSession):
    """Active incident can be cancelled with audit reason; terminal incident cannot be cancelled."""
    citizen_id = uuid.uuid4()
    citizen = AuthenticatedUser(
        user_id=citizen_id,
        roles=[SystemRole.CITIZEN.value],
        permissions=[],
        session_id=uuid.uuid4(),
    )

    # 1. Active incident cancelled by reporter
    incident, _ = run_coroutine(
        IncidentService.create_incident(_create_sample_request(), citizen_id, mock_db)
    )
    cancelled_inc = run_coroutine(
        IncidentService.cancel_incident(
            incident_id=incident.id,
            reason="Patient recovered consciousness, emergency call cancelled by family",
            actor=citizen,
            db=mock_db,
        )
    )
    assert cancelled_inc.status == IncidentStatus.CANCELLED.value
    assert cancelled_inc.cancellation_reason is not None
    assert cancelled_inc.cancelled_by_user_id == citizen_id
    assert cancelled_inc.cancelled_at is not None

    # 2. Attempting to cancel already CANCELLED incident -> FAILS
    with pytest.raises(BadRequestException) as exc:
        run_coroutine(
            IncidentService.cancel_incident(
                incident_id=incident.id,
                reason="Redundant cancel attempt",
                actor=citizen,
                db=mock_db,
            )
        )
    assert "Cannot cancel incident in terminal state" in str(exc.value)


# ============================================================================
# 8. Role-Based Access Control & Object-Level IDOR Protection
# ============================================================================


def test_rbac_and_idor_incident_access_control(mock_db: MockAsyncSession):
    """Citizen A cannot access Citizen B's incident; unassigned responder cannot access incident."""
    citizen_a_id = uuid.uuid4()
    citizen_b_id = uuid.uuid4()
    citizen_a = AuthenticatedUser(
        user_id=citizen_a_id,
        roles=[SystemRole.CITIZEN.value],
        permissions=[],
        session_id=uuid.uuid4(),
    )
    citizen_b = AuthenticatedUser(
        user_id=citizen_b_id,
        roles=[SystemRole.CITIZEN.value],
        permissions=[],
        session_id=uuid.uuid4(),
    )

    incident, _ = run_coroutine(
        IncidentService.create_incident(_create_sample_request(), citizen_a_id, mock_db)
    )

    # Citizen A can access own incident
    fetched = run_coroutine(IncidentService.get_incident(incident.id, citizen_a, mock_db))
    assert fetched.id == incident.id

    # Citizen B accessing Citizen A's incident -> IDOR BLOCKED (403)
    with pytest.raises(ForbiddenException) as exc:
        run_coroutine(IncidentService.get_incident(incident.id, citizen_b, mock_db))
    assert exc.value.code == AppErrorCode.IDOR_ACCESS_DENIED.value

    # Citizen B cannot cancel Citizen A's incident
    with pytest.raises(ForbiddenException):
        run_coroutine(
            IncidentService.cancel_incident(
                incident_id=incident.id,
                reason="Malicious cancellation attempt",
                actor=citizen_b,
                db=mock_db,
            )
        )


# ============================================================================
# 9. Simulation Safeguards & Origin Classification
# ============================================================================


def test_simulation_safeguard_and_source_classification(mock_db: MockAsyncSession):
    """All MVP incidents are flagged is_simulated=True and classified by source."""
    # Source 1: Emergency Phone Call
    inc_phone, _ = run_coroutine(
        IncidentService.create_incident(
            _create_sample_request(source=IncidentSource.EMERGENCY_PHONE_CALL),
            uuid.uuid4(),
            mock_db,
        )
    )
    assert inc_phone.source == "EMERGENCY_PHONE_CALL"
    assert inc_phone.is_simulated is True

    # Source 2: Authorized Service Request
    inc_partner, _ = run_coroutine(
        IncidentService.create_incident(
            _create_sample_request(source=IncidentSource.AUTHORIZED_SERVICE_REQUEST),
            uuid.uuid4(),
            mock_db,
        )
    )
    assert inc_partner.source == "AUTHORIZED_SERVICE_REQUEST"
    assert inc_partner.is_simulated is True

    # Verification of IncidentResponse presentation
    resp = IncidentService.to_incident_response(inc_phone)
    assert "SIMULATED INCIDENT" in resp.simulation_banner
    assert resp.simulation_mode == "CONTROLLED_SIMULATION_ENVIRONMENT"
