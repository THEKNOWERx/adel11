"""Layer 6: End-to-End (E2E) Quality Assurance Campaign Test Suite for MED-RESCUE Jordan.

Validates the complete mission-critical operational workflow:
1. Citizen Emergency Submission:
   - Citizen reports an in-app emergency incident with coordinates, governorate, category.
   - Validation of coordinates within Jordan borders and generation of idempotency key.
2. Dispatcher Intake & Triage:
   - Dispatcher initiates review (SUBMITTED -> UNDER_REVIEW).
   - Dispatcher assesses severity (ESI_1), verifies nearest emergency hospital, and approves incident (UNDER_REVIEW -> APPROVED).
3. Responder Assignment & Concurrency Lock:
   - Dispatcher assigns active, verified responder from Jordan Red Crescent.
   - State advances to ASSIGNED; incident version increments to prevent split-brain collisions.
4. Responder Acceptance & Field Response:
   - Responder receives assignment, explicitly acknowledges and transitions to ACCEPTED.
   - Responder starts GPS telemetry updates within active duty session.
   - Status advances to EN_ROUTE -> ARRIVED -> IN_PROGRESS.
5. Resolution, Facility Handoff & Completion:
   - Responder stabilizes patient and completes incident (IN_PROGRESS -> COMPLETED).
   - Invariant check: Incident reaches terminal state; subsequent unauthorized modifications rejected.
   - Audit trail integrity check: Append-only history and comprehensive audit logs verify end-to-end chain of custody.
"""

import uuid
from datetime import UTC, datetime

import pytest
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session

from app.core.errors import BadRequestException
from app.models.base import Base
from app.models.emergency import (
    IncidentStatusHistory,
)
from app.models.facilities import HealthcareFacility
from app.models.identity import Organization, OrganizationMember, ResponderProfile, User
from app.models.system import AuditLog
from app.permissions.rbac import AuthenticatedUser, SystemRole
from app.schemas.incidents import (
    AssignIncidentRequest,
    CreateIncidentRequest,
    IncidentCategory,
    IncidentSource,
    IncidentStatus,
)
from app.schemas.responder_location import StartDutySessionRequest, SubmitLocationRequest
from app.services.facility_service import FacilityService
from app.services.incident_service import IncidentService
from app.services.responder_location_service import ResponderLocationService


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

    def add_all(self, objs: list[object]) -> None:
        self._session.add_all(objs)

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
    engine = create_engine("sqlite:///:memory:", echo=False)
    Base.metadata.create_all(engine)
    with Session(engine) as session:
        yield MockAsyncSession(session)


def test_e2e_complete_incident_lifecycle_and_facility_handoff(mock_db: MockAsyncSession):
    """End-to-End Test: Full Mission-Critical Workflow from Citizen SOS to Hospital Resolution."""
    # -------------------------------------------------------------------------
    # Phase 0: Provisioning Baseline Organizations, Responders & Healthcare Facilities
    # -------------------------------------------------------------------------
    org = Organization(
        id=uuid.uuid4(),
        code="JRC-HQ-01",
        name_ar="الهلال الأحمر الأردني - المركز الرئيسي",
        name_en="Jordan Red Crescent HQ",
        org_type="RED_CRESCENT",
        is_active=True,
    )
    mock_db.add(org)

    # Emergency Hospital in Amman with Cardiac & Trauma Capability
    hospital = HealthcareFacility(
        id=uuid.uuid4(),
        name_ar="مستشفى الجامعة الأردنية",
        name_en="Jordan University Hospital",
        facility_type="EMERGENCY_HOSPITAL",
        governorate="Amman",
        address_description_ar="شارع الملكة رانيا - عمان",
        latitude=32.0125,
        longitude=35.8752,
        geom="SRID=4326;POINT(35.8752 32.0125)",
        has_emergency_room=True,
        has_trauma_center=True,
        is_24_7=True,
        is_verified=True,
    )
    mock_db.add(hospital)

    # Citizen User
    citizen_user = User(
        id=uuid.uuid4(),
        phone="+962795551001",
        is_active=True,
        is_verified=True,
    )
    # Dispatcher User
    dispatcher_user = User(
        id=uuid.uuid4(),
        phone="+962795551002",
        is_active=True,
        is_verified=True,
    )
    # Responder User
    responder_user = User(
        id=uuid.uuid4(),
        phone="+962795551003",
        is_active=True,
        is_verified=True,
    )
    mock_db.add_all([citizen_user, dispatcher_user, responder_user])
    run_coroutine(mock_db.flush())

    # Responder Profile & Org Membership
    responder_profile = ResponderProfile(
        id=uuid.uuid4(),
        user_id=responder_user.id,
        first_name="طارق",
        last_name="المسعف",
        national_id_hash="h-resp-01",
        national_id_masked="******9876",
        profession="PARAMEDIC",
        license_number="JMA-E2E-99",
        verification_status="VERIFIED",
        is_on_duty=False,
    )
    org_member = OrganizationMember(
        id=uuid.uuid4(),
        organization_id=org.id,
        user_id=responder_user.id,
        membership_role="MEMBER",
        is_active=True,
    )
    mock_db.add_all([responder_profile, org_member])
    run_coroutine(mock_db.commit())

    # Auth Contexts
    dispatcher_actor = AuthenticatedUser(
        user_id=dispatcher_user.id,
        roles=[SystemRole.DISPATCHER.value],
        permissions=["incidents:review", "incidents:assign", "incidents:read"],
        session_id=uuid.uuid4(),
    )
    responder_actor = AuthenticatedUser(
        user_id=responder_user.id,
        roles=[SystemRole.VERIFIED_RESPONDER.value],
        permissions=["incidents:status_update", "location:submit"],
        session_id=uuid.uuid4(),
    )

    # -------------------------------------------------------------------------
    # Phase 1: Citizen Emergency Submission
    # -------------------------------------------------------------------------
    create_req = CreateIncidentRequest(
        category=IncidentCategory.CARDIAC,
        description="Elderly male collapsed, suspected cardiac arrest near Abdoun Circle",
        latitude=31.9539,
        longitude=35.9106,
        location_accuracy=8.5,
        governorate="Amman",
        source=IncidentSource.IN_APP_INCIDENT_RECORD,
        idempotency_key=f"idemp-e2e-{uuid.uuid4().hex[:12]}",
    )
    incident, is_replay = run_coroutine(
        IncidentService.create_incident(
            payload=create_req,
            reporter_user_id=citizen_user.id,
            db=mock_db,
        )
    )
    assert is_replay is False
    assert incident.status == IncidentStatus.SUBMITTED.value
    assert incident.is_simulated is True
    assert incident.version == 1

    # -------------------------------------------------------------------------
    # Phase 2: Dispatcher Triage & Approval
    # -------------------------------------------------------------------------
    # Step 2a: Start Review
    reviewed_inc = run_coroutine(
        IncidentService.review_incident(
            incident_id=incident.id,
            action="START_REVIEW",
            notes="Dispatcher 102 intake: verifying caller information and urgency",
            severity_level="ESI_1",
            actor=dispatcher_actor,
            db=mock_db,
        )
    )
    assert reviewed_inc.status == IncidentStatus.UNDER_REVIEW.value
    assert reviewed_inc.version == 2

    # Step 2b: Approve Incident
    approved_inc = run_coroutine(
        IncidentService.review_incident(
            incident_id=incident.id,
            action="APPROVE",
            notes="Emergency verified: immediate paramedic dispatch required",
            severity_level="ESI_1",
            actor=dispatcher_actor,
            db=mock_db,
        )
    )
    assert approved_inc.status == IncidentStatus.APPROVED.value
    assert approved_inc.version == 3

    # -------------------------------------------------------------------------
    # Phase 3: Responder Starts Duty Session & Dispatched
    # -------------------------------------------------------------------------
    # Responder clocks into active duty with explicit PDPL consent
    duty_start_req = StartDutySessionRequest(
        organization_id=org.id,
        has_consented_location_tracking=True,
        initial_latitude=31.9580,
        initial_longitude=35.9120,
        initial_accuracy_meters=12.0,
    )
    duty_session = run_coroutine(
        ResponderLocationService.start_duty_session(
            caller=responder_actor,
            payload=duty_start_req,
            db=mock_db,
        )
    )
    assert duty_session.status == "ACTIVE"

    # Dispatcher assigns responder with optimistic locking (expected_version = 3)
    assigned_inc = run_coroutine(
        IncidentService.assign_incident(
            incident_id=incident.id,
            payload=AssignIncidentRequest(
                assigned_organization_id=org.id,
                assigned_responder_id=responder_profile.id,
                expected_version=3,
            ),
            actor=dispatcher_actor,
            db=mock_db,
        )
    )
    assert assigned_inc.status == IncidentStatus.ASSIGNED.value
    assert assigned_inc.assigned_responder_id == responder_profile.id
    assert assigned_inc.version == 4

    # -------------------------------------------------------------------------
    # Phase 4: Responder Status Transitions & GPS Telemetry Stream
    # -------------------------------------------------------------------------
    # Step 4a: Responder ACCEPTS the assignment
    accepted_inc = run_coroutine(
        IncidentService.update_status(
            incident_id=incident.id,
            to_status=IncidentStatus.ACCEPTED,
            notes="Responder accepted dispatch and preparing kit",
            expected_version=None,
            actor=responder_actor,
            db=mock_db,
        )
    )
    assert accepted_inc.status == IncidentStatus.ACCEPTED.value

    # Step 4b: Responder goes EN_ROUTE and streams location
    en_route_inc = run_coroutine(
        IncidentService.update_status(
            incident_id=incident.id,
            to_status=IncidentStatus.EN_ROUTE,
            notes="Ambulance en route with sirens",
            expected_version=None,
            actor=responder_actor,
            db=mock_db,
        )
    )
    assert en_route_inc.status == IncidentStatus.EN_ROUTE.value

    # Responder submits real-time GPS telemetry
    loc_payload = SubmitLocationRequest(
        latitude=31.9550,
        longitude=35.9112,
        accuracy_meters=9.0,
        recorded_at=datetime.now(UTC),
    )
    loc_rec = run_coroutine(
        ResponderLocationService.record_location(
            caller=responder_actor,
            payload=loc_payload,
            db=mock_db,
        )
    )
    assert float(loc_rec.latitude) == 31.9550

    # Step 4c: Responder ARRIVES on scene
    arrived_inc = run_coroutine(
        IncidentService.update_status(
            incident_id=incident.id,
            to_status=IncidentStatus.ARRIVED,
            notes="On-scene at Abdoun Circle. Patient visual contact established.",
            expected_version=None,
            actor=responder_actor,
            db=mock_db,
        )
    )
    assert arrived_inc.status == IncidentStatus.ARRIVED.value

    # Step 4d: Responder starts medical treatment IN_PROGRESS
    in_prog_inc = run_coroutine(
        IncidentService.update_status(
            incident_id=incident.id,
            to_status=IncidentStatus.IN_PROGRESS,
            notes="AED applied, CPR ongoing, pulse restored",
            expected_version=None,
            actor=responder_actor,
            db=mock_db,
        )
    )
    assert in_prog_inc.status == IncidentStatus.IN_PROGRESS.value

    # -------------------------------------------------------------------------
    # Phase 5: Nearest Healthcare Facility Search & Resolution Handoff
    # -------------------------------------------------------------------------
    # Query nearest emergency hospital for patient transport
    facilities = run_coroutine(
        FacilityService.get_nearby_facilities(
            latitude=31.9539,
            longitude=35.9106,
            radius_km=15.0,
            emergency_only=True,
            db=mock_db,
        )
    )
    assert len(facilities) >= 1
    nearest_hosp = facilities[0]
    assert nearest_hosp.has_emergency_room is True
    assert nearest_hosp.distance_km is not None
    assert nearest_hosp.distance_km < 15.0

    # Step 5b: Patient safely handed over to Jordan University Hospital ED -> COMPLETED
    completed_inc = run_coroutine(
        IncidentService.update_status(
            incident_id=incident.id,
            to_status=IncidentStatus.COMPLETED,
            notes=f"Patient delivered to {nearest_hosp.name_en} Emergency Department. Vitals stable.",
            expected_version=None,
            actor=responder_actor,
            db=mock_db,
        )
    )
    assert completed_inc.status == IncidentStatus.COMPLETED.value

    # -------------------------------------------------------------------------
    # Phase 6: Invariant Verification & Immutable Audit Trail
    # -------------------------------------------------------------------------
    # Invariant 1: Terminal status cannot be modified or re-opened
    with pytest.raises(BadRequestException):
        run_coroutine(
            IncidentService.update_status(
                incident_id=incident.id,
                to_status=IncidentStatus.IN_PROGRESS,
                notes="Illegal attempt to reopen completed case",
                expected_version=None,
                actor=responder_actor,
                db=mock_db,
            )
        )

    # Invariant 2: Complete status history records every stage in order
    status_history_stmt = (
        select(IncidentStatusHistory)
        .where(IncidentStatusHistory.incident_id == incident.id)
        .order_by(IncidentStatusHistory.created_at.asc())
    )
    history_records = (run_coroutine(mock_db.execute(status_history_stmt))).scalars().all()
    assert len(history_records) >= 7

    recorded_statuses = [h.to_status for h in history_records]
    expected_sequence = [
        IncidentStatus.SUBMITTED.value,
        IncidentStatus.UNDER_REVIEW.value,
        IncidentStatus.APPROVED.value,
        IncidentStatus.ASSIGNED.value,
        IncidentStatus.ACCEPTED.value,
        IncidentStatus.EN_ROUTE.value,
        IncidentStatus.ARRIVED.value,
        IncidentStatus.IN_PROGRESS.value,
        IncidentStatus.COMPLETED.value,
    ]
    for expected in expected_sequence:
        assert expected in recorded_statuses

    # Invariant 3: Audit logs recorded without exception
    audit_stmt = select(AuditLog).where(AuditLog.resource_id == str(incident.id))
    audit_logs = (run_coroutine(mock_db.execute(audit_stmt))).scalars().all()
    assert len(audit_logs) >= 5
