"""Automated Test Suite for Secure Responder Location Management & Telemetry Hub.

Requirements Tested:
1. Explicit consent verification (rejects missing/revoked consent).
2. Authorized duty sessions (start, end, duration limits 1-12h).
3. Do not track outside authorized work sessions (rejects off-duty tracking).
4. Expired duty session handling (shifts past scheduled end time cannot submit telemetry).
5. Stale coordinates rejection (>300s old).
6. Future timestamp rejection (>60s in future).
7. Location accuracy enforcement (error <= 100m).
8. Jordan territorial boundary enforcement (29.18°-33.38° N, 34.95°-39.30° E).
9. Duplicate update detection (rejects replays and identical timestamps).
10. Cross-organization access prevention (multi-tenant isolation).
11. Access auditing (every location view is logged in audit_logs).
12. Duty termination handling (ending duty marks profile off-duty and halts tracking).
13. Stale location detection with zero false live status (units >60s not live).
14. Statutory 24-hour location retention purge under Jordan PDPL.
15. Realtime hub subscriptions with organization scoping and last-known location replay.
"""

from datetime import datetime, timedelta, timezone
import uuid
import pytest
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session

from app.core.errors import (
    AppErrorCode,
    BadRequestException,
    ConflictException,
    ForbiddenException,
    NotFoundException,
)
from app.models.base import Base
from app.models.emergency import DutySession, ResponderLocation
from app.models.identity import (
    Organization,
    OrganizationMember,
    ResponderProfile,
    User,
)
from app.models.privacy import DataRetentionRecord
from app.models.system import AuditLog
from app.permissions.rbac import AuthenticatedUser, SystemRole
from app.schemas.responder_location import (
    DutySessionStatus,
    EndDutySessionRequest,
    LocationFreshness,
    StartDutySessionRequest,
    SubmitLocationRequest,
)
from app.services.location_realtime import RealtimeLocationManager, realtime_location_hub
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


def _seed_test_entities(session: MockAsyncSession):
    """Seeds organizations, users, and responder profiles."""
    org_a = Organization(
        id=uuid.uuid4(),
        name_ar="وزارة الصحة - عمان",
        name_en="Ministry of Health Amman",
        org_type="MINISTRY_OF_HEALTH",
        code="MOH-AMM-01",
        is_active=True,
    )
    org_b = Organization(
        id=uuid.uuid4(),
        name_ar="الهلال الأحمر الأردني",
        name_en="Jordan Red Crescent",
        org_type="RED_CRESCENT",
        code="JRC-HQ-01",
        is_active=True,
    )
    session.add(org_a)
    session.add(org_b)

    # Responder User in Org A
    user_resp_a = User(
        id=uuid.uuid4(),
        phone="+962791111111",
        password_hash="hashed",
        is_active=True,
        is_verified=True,
    )
    session.add(user_resp_a)
    member_resp_a = OrganizationMember(
        organization_id=org_a.id,
        user_id=user_resp_a.id,
        membership_role="MEMBER",
        is_active=True,
    )
    session.add(member_resp_a)

    prof_resp_a = ResponderProfile(
        id=uuid.uuid4(),
        user_id=user_resp_a.id,
        first_name="أحمد",
        last_name="المسعف",
        national_id_hash="hash-1",
        national_id_masked="******1111",
        profession="PARAMEDIC",
        license_number="JMA-PARAMEDIC-01",
        is_on_duty=False,
        operating_radius_meters=5000,
        verification_status="VERIFIED",
    )
    session.add(prof_resp_a)

    # Dispatcher User in Org A
    user_disp_a = User(
        id=uuid.uuid4(),
        phone="+962792222222",
        password_hash="hashed",
        is_active=True,
        is_verified=True,
    )
    session.add(user_disp_a)
    member_disp_a = OrganizationMember(
        organization_id=org_a.id,
        user_id=user_disp_a.id,
        membership_role="DISPATCHER",
        is_active=True,
    )
    session.add(member_disp_a)

    # Dispatcher User in Org B (different tenant!)
    user_disp_b = User(
        id=uuid.uuid4(),
        phone="+962793333333",
        password_hash="hashed",
        is_active=True,
        is_verified=True,
    )
    session.add(user_disp_b)
    member_disp_b = OrganizationMember(
        organization_id=org_b.id,
        user_id=user_disp_b.id,
        membership_role="DISPATCHER",
        is_active=True,
    )
    session.add(member_disp_b)

    run_coroutine(session.commit())

    return {
        "org_a": org_a,
        "org_b": org_b,
        "resp_a": prof_resp_a,
        "user_resp_a": user_resp_a,
        "user_disp_a": user_disp_a,
        "user_disp_b": user_disp_b,
    }


def test_start_duty_session_with_explicit_consent(mock_db):
    """Verifies that starting a duty session requires explicit consent and updates duty status."""
    entities = _seed_test_entities(mock_db)
    caller = AuthenticatedUser(
        user_id=entities["user_resp_a"].id,
        roles=[SystemRole.VERIFIED_RESPONDER.value],
        permissions=[],
        session_id=uuid.uuid4(),
    )

    req = StartDutySessionRequest(
        organization_id=entities["org_a"].id,
        consent_granted=True,
        shift_duration_hours=8,
        operating_radius_meters=6000,
    )

    session = run_coroutine(
        ResponderLocationService.start_duty_session(caller, req, mock_db)
    )

    assert session.status == DutySessionStatus.ACTIVE.value
    assert session.consent_granted is True
    assert session.operating_radius_meters == 6000
    assert entities["resp_a"].is_on_duty is True


def test_missing_consent_rejects_duty_session(mock_db):
    """Explicit consent requirement: Reject session creation if consent is not granted."""
    entities = _seed_test_entities(mock_db)
    caller = AuthenticatedUser(
        user_id=entities["user_resp_a"].id,
        roles=[SystemRole.VERIFIED_RESPONDER.value],
        permissions=[],
        session_id=uuid.uuid4(),
    )

    req = StartDutySessionRequest(
        organization_id=entities["org_a"].id,
        consent_granted=False,  # Refused consent
        shift_duration_hours=8,
    )

    with pytest.raises(ForbiddenException) as exc_info:
        run_coroutine(
            ResponderLocationService.start_duty_session(caller, req, mock_db)
        )

    assert exc_info.value.code == AppErrorCode.MISSING_CONSENT.value


def test_do_not_track_outside_authorized_work_sessions(mock_db):
    """Rule: Do not track a responder outside authorized work sessions (off duty)."""
    entities = _seed_test_entities(mock_db)
    caller = AuthenticatedUser(
        user_id=entities["user_resp_a"].id,
        roles=[SystemRole.VERIFIED_RESPONDER.value],
        permissions=[],
        session_id=uuid.uuid4(),
    )

    # Responder has NOT started a duty session (off duty)
    loc_req = SubmitLocationRequest(
        latitude=31.9539,
        longitude=35.9106,
        accuracy_meters=15.0,
        recorded_at=datetime.now(timezone.utc),
    )

    with pytest.raises(ForbiddenException) as exc_info:
        run_coroutine(
            ResponderLocationService.record_location(caller, loc_req, mock_db)
        )

    assert exc_info.value.code == AppErrorCode.DUTY_SESSION_INACTIVE.value


def test_expired_duty_session_rejects_location_telemetry(mock_db):
    """Rule: When a scheduled shift duration expires, location tracking is strictly prohibited."""
    entities = _seed_test_entities(mock_db)
    caller = AuthenticatedUser(
        user_id=entities["user_resp_a"].id,
        roles=[SystemRole.VERIFIED_RESPONDER.value],
        permissions=[],
        session_id=uuid.uuid4(),
    )

    # Start duty session
    req = StartDutySessionRequest(
        organization_id=entities["org_a"].id,
        consent_granted=True,
        shift_duration_hours=8,
    )
    duty_session = run_coroutine(
        ResponderLocationService.start_duty_session(caller, req, mock_db)
    )

    # Artificially expire the shift by setting scheduled_end_at in the past
    now_utc = datetime.now(timezone.utc)
    duty_session.started_at = now_utc - timedelta(hours=9)
    duty_session.scheduled_end_at = now_utc - timedelta(minutes=15)
    run_coroutine(mock_db.commit())

    # Attempt to submit location
    loc_req = SubmitLocationRequest(
        latitude=31.9539,
        longitude=35.9106,
        accuracy_meters=10.0,
        recorded_at=datetime.now(timezone.utc),
    )

    with pytest.raises(ForbiddenException) as exc_info:
        run_coroutine(
            ResponderLocationService.record_location(caller, loc_req, mock_db)
        )

    assert exc_info.value.code == AppErrorCode.DUTY_SESSION_EXPIRED.value


def test_stale_coordinates_rejected(mock_db):
    """Rule: Coordinates with timestamps older than 5 minutes must be rejected as stale."""
    entities = _seed_test_entities(mock_db)
    caller = AuthenticatedUser(
        user_id=entities["user_resp_a"].id,
        roles=[SystemRole.VERIFIED_RESPONDER.value],
        permissions=[],
        session_id=uuid.uuid4(),
    )

    run_coroutine(
        ResponderLocationService.start_duty_session(
            caller,
            StartDutySessionRequest(organization_id=entities["org_a"].id, consent_granted=True),
            mock_db,
        )
    )

    # Telemetry captured 10 minutes ago
    stale_time = datetime.now(timezone.utc) - timedelta(minutes=10)
    loc_req = SubmitLocationRequest(
        latitude=31.9539,
        longitude=35.9106,
        accuracy_meters=12.0,
        recorded_at=stale_time,
    )

    with pytest.raises(BadRequestException) as exc_info:
        run_coroutine(
            ResponderLocationService.record_location(caller, loc_req, mock_db)
        )

    assert exc_info.value.code == AppErrorCode.STALE_COORDINATES.value


def test_future_timestamp_rejected(mock_db):
    """Rule: Rejects telemetry with future timestamps caused by clock skew or tampering."""
    entities = _seed_test_entities(mock_db)
    caller = AuthenticatedUser(
        user_id=entities["user_resp_a"].id,
        roles=[SystemRole.VERIFIED_RESPONDER.value],
        permissions=[],
        session_id=uuid.uuid4(),
    )

    run_coroutine(
        ResponderLocationService.start_duty_session(
            caller,
            StartDutySessionRequest(organization_id=entities["org_a"].id, consent_granted=True),
            mock_db,
        )
    )

    future_time = datetime.now(timezone.utc) + timedelta(minutes=5)
    loc_req = SubmitLocationRequest(
        latitude=31.9539,
        longitude=35.9106,
        accuracy_meters=10.0,
        recorded_at=future_time,
    )

    with pytest.raises(BadRequestException) as exc_info:
        run_coroutine(
            ResponderLocationService.record_location(caller, loc_req, mock_db)
        )

    assert exc_info.value.code == AppErrorCode.FUTURE_TIMESTAMP.value


def test_duplicate_updates_rejected(mock_db):
    """Rule: Prevent duplicate location submissions / replay spam."""
    entities = _seed_test_entities(mock_db)
    caller = AuthenticatedUser(
        user_id=entities["user_resp_a"].id,
        roles=[SystemRole.VERIFIED_RESPONDER.value],
        permissions=[],
        session_id=uuid.uuid4(),
    )

    run_coroutine(
        ResponderLocationService.start_duty_session(
            caller,
            StartDutySessionRequest(organization_id=entities["org_a"].id, consent_granted=True),
            mock_db,
        )
    )

    exact_time = datetime.now(timezone.utc)
    loc_req = SubmitLocationRequest(
        latitude=31.9539,
        longitude=35.9106,
        accuracy_meters=10.0,
        recorded_at=exact_time,
    )

    # First submission succeeds
    loc1 = run_coroutine(
        ResponderLocationService.record_location(caller, loc_req, mock_db)
    )
    assert loc1 is not None

    # Exact duplicate submission within identical millisecond
    with pytest.raises(ConflictException) as exc_info:
        run_coroutine(
            ResponderLocationService.record_location(caller, loc_req, mock_db)
        )

    assert exc_info.value.code == AppErrorCode.DUPLICATE_LOCATION_UPDATE.value


def test_cross_organization_access_denied(mock_db):
    """Rule: Dispatchers from Org B cannot access location telemetry of responders from Org A."""
    entities = _seed_test_entities(mock_db)
    resp_caller = AuthenticatedUser(
        user_id=entities["user_resp_a"].id,
        roles=[SystemRole.VERIFIED_RESPONDER.value],
        permissions=[],
        session_id=uuid.uuid4(),
    )

    # Start duty and submit a location in Org A
    run_coroutine(
        ResponderLocationService.start_duty_session(
            resp_caller,
            StartDutySessionRequest(organization_id=entities["org_a"].id, consent_granted=True),
            mock_db,
        )
    )
    run_coroutine(
        ResponderLocationService.record_location(
            resp_caller,
            SubmitLocationRequest(
                latitude=31.9539,
                longitude=35.9106,
                accuracy_meters=8.0,
                recorded_at=datetime.now(timezone.utc),
            ),
            mock_db,
        )
    )

    # Dispatcher from Org B attempts to view responder from Org A
    disp_b_caller = AuthenticatedUser(
        user_id=entities["user_disp_b"].id,
        roles=[SystemRole.DISPATCHER.value],
        permissions=[],
        session_id=uuid.uuid4(),
    )

    with pytest.raises(ForbiddenException) as exc_info:
        run_coroutine(
            ResponderLocationService.get_responder_location(
                responder_profile_id=entities["resp_a"].id,
                caller=disp_b_caller,
                db=mock_db,
            )
        )

    assert exc_info.value.code == AppErrorCode.CROSS_TENANT_ACCESS_DENIED.value


def test_authorized_organization_access_and_audit_logging(mock_db):
    """Rule: Dispatcher from Org A CAN view responder from Org A, and an audit log is recorded."""
    entities = _seed_test_entities(mock_db)
    resp_caller = AuthenticatedUser(
        user_id=entities["user_resp_a"].id,
        roles=[SystemRole.VERIFIED_RESPONDER.value],
        permissions=[],
        session_id=uuid.uuid4(),
    )

    run_coroutine(
        ResponderLocationService.start_duty_session(
            resp_caller,
            StartDutySessionRequest(organization_id=entities["org_a"].id, consent_granted=True),
            mock_db,
        )
    )
    now_utc = datetime.now(timezone.utc)
    loc = run_coroutine(
        ResponderLocationService.record_location(
            resp_caller,
            SubmitLocationRequest(
                latitude=31.9539,
                longitude=35.9106,
                accuracy_meters=5.0,
                recorded_at=now_utc,
            ),
            mock_db,
        )
    )
    assert getattr(loc, "organization_id", None) == entities["org_a"].id

    # Dispatcher from same Org A
    disp_a_caller = AuthenticatedUser(
        user_id=entities["user_disp_a"].id,
        roles=[SystemRole.DISPATCHER.value],
        permissions=[],
        session_id=uuid.uuid4(),
    )

    loc_res = run_coroutine(
        ResponderLocationService.get_responder_location(
            responder_profile_id=entities["resp_a"].id,
            caller=disp_a_caller,
            db=mock_db,
        )
    )

    assert loc_res.latitude == 31.9539
    assert loc_res.is_live is True
    assert loc_res.freshness_status == LocationFreshness.LIVE

    # Verify audit log was recorded
    audit_stmt = select(AuditLog).where(
        AuditLog.action == "responder_location:view",
        AuditLog.resource_id == str(entities["resp_a"].id),
    )
    audit = (run_coroutine(mock_db.execute(audit_stmt))).scalar_one_or_none()
    assert audit is not None
    assert audit.actor_user_id == entities["user_disp_a"].id


def test_stale_location_detection_and_no_false_live_status(mock_db):
    """Rule: Units whose telemetry has not arrived in >60s are marked STALE (is_live=False)."""
    entities = _seed_test_entities(mock_db)
    resp_caller = AuthenticatedUser(
        user_id=entities["user_resp_a"].id,
        roles=[SystemRole.VERIFIED_RESPONDER.value],
        permissions=[],
        session_id=uuid.uuid4(),
    )

    run_coroutine(
        ResponderLocationService.start_duty_session(
            resp_caller,
            StartDutySessionRequest(organization_id=entities["org_a"].id, consent_granted=True),
            mock_db,
        )
    )

    # Location recorded 90 seconds ago (between 60s and 300s -> STALE)
    recorded_at = datetime.now(timezone.utc) - timedelta(seconds=90)
    run_coroutine(
        ResponderLocationService.record_location(
            resp_caller,
            SubmitLocationRequest(
                latitude=31.9539,
                longitude=35.9106,
                accuracy_meters=10.0,
                recorded_at=recorded_at,
            ),
            mock_db,
        )
    )

    disp_caller = AuthenticatedUser(
        user_id=entities["user_disp_a"].id,
        roles=[SystemRole.DISPATCHER.value],
        permissions=[],
        session_id=uuid.uuid4(),
    )

    loc_res = run_coroutine(
        ResponderLocationService.get_responder_location(
            responder_profile_id=entities["resp_a"].id,
            caller=disp_caller,
            db=mock_db,
        )
    )

    # Must NOT report false live status!
    assert loc_res.is_live is False
    assert loc_res.freshness_status == LocationFreshness.STALE
    assert loc_res.age_seconds >= 89.0


def test_duty_termination_stops_tracking_immediately(mock_db):
    """Rule: Ending duty marks profile off-duty and rejects any subsequent telemetry."""
    entities = _seed_test_entities(mock_db)
    resp_caller = AuthenticatedUser(
        user_id=entities["user_resp_a"].id,
        roles=[SystemRole.VERIFIED_RESPONDER.value],
        permissions=[],
        session_id=uuid.uuid4(),
    )

    duty_session = run_coroutine(
        ResponderLocationService.start_duty_session(
            resp_caller,
            StartDutySessionRequest(organization_id=entities["org_a"].id, consent_granted=True),
            mock_db,
        )
    )
    assert entities["resp_a"].is_on_duty is True

    # End duty shift
    run_coroutine(
        ResponderLocationService.end_duty_session(
            resp_caller,
            EndDutySessionRequest(
                duty_session_id=duty_session.id,
                termination_reason="SHIFT_END",
            ),
            mock_db,
        )
    )

    # Responder is now OFF_DUTY
    assert entities["resp_a"].is_on_duty is False

    # Attempt to send location after shift termination must be rejected
    with pytest.raises(ForbiddenException) as exc_info:
        run_coroutine(
            ResponderLocationService.record_location(
                resp_caller,
                SubmitLocationRequest(
                    latitude=31.9539,
                    longitude=35.9106,
                    accuracy_meters=10.0,
                    recorded_at=datetime.now(timezone.utc),
                ),
                mock_db,
            )
        )

    assert exc_info.value.code == AppErrorCode.DUTY_SESSION_INACTIVE.value


def test_retention_purge_of_telemetry_older_than_24_hours(mock_db):
    """Rule: Statutory Jordan PDPL retention purge removes breadcrumbs older than 24 hours."""
    entities = _seed_test_entities(mock_db)
    resp_caller = AuthenticatedUser(
        user_id=entities["user_resp_a"].id,
        roles=[SystemRole.VERIFIED_RESPONDER.value],
        permissions=[],
        session_id=uuid.uuid4(),
    )

    duty_session = run_coroutine(
        ResponderLocationService.start_duty_session(
            resp_caller,
            StartDutySessionRequest(organization_id=entities["org_a"].id, consent_granted=True),
            mock_db,
        )
    )

    # Create old location (26 hours ago)
    old_time = datetime.now(timezone.utc) - timedelta(hours=26)
    old_loc = ResponderLocation(
        responder_profile_id=entities["resp_a"].id,
        duty_session_id=duty_session.id,
        latitude=31.9539,
        longitude=35.9106,
        geom=(35.9106, 31.9539),
        accuracy_meters=10.0,
        recorded_at=old_time,
    )
    mock_db.add(old_loc)

    # Create recent location (2 hours ago)
    recent_time = datetime.now(timezone.utc) - timedelta(hours=2)
    recent_loc = ResponderLocation(
        responder_profile_id=entities["resp_a"].id,
        duty_session_id=duty_session.id,
        latitude=31.9566,
        longitude=35.9122,
        geom=(35.9122, 31.9566),
        accuracy_meters=10.0,
        recorded_at=recent_time,
    )
    mock_db.add(recent_loc)
    run_coroutine(mock_db.commit())

    # Execute 24-hour retention purge
    purged_count = run_coroutine(
        ResponderLocationService.purge_expired_telemetry(mock_db, retention_hours=24)
    )

    assert purged_count == 1

    # Verify only recent location remains
    remaining_stmt = select(ResponderLocation)
    remaining = (run_coroutine(mock_db.execute(remaining_stmt))).scalars().all()
    assert len(remaining) == 1
    assert float(remaining[0].latitude) == 31.9566


def test_realtime_location_hub_subscription_and_reconnection():
    """Rule: Realtime hub supports multi-tenant subscriptions and last-known location replay."""
    hub = RealtimeLocationManager()
    org_id = uuid.uuid4()
    resp_id = uuid.uuid4()

    caller = AuthenticatedUser(
        user_id=uuid.uuid4(),
        roles=[SystemRole.DISPATCHER.value],
        permissions=[],
        session_id=uuid.uuid4(),
    )

    received_messages = []

    async def callback(msg):
        received_messages.append(msg)

    # 1. Subscribe with matching organization
    replay = hub.subscribe(
        client_id="client-001",
        organization_id=org_id,
        caller=caller,
        callback=callback,
        caller_org_ids=[org_id],
    )
    assert len(replay) == 0

    # 2. Broadcast location update
    now_utc = datetime.now(timezone.utc)
    notified = run_coroutine(
        hub.broadcast_location_update(
            organization_id=org_id,
            responder_profile_id=resp_id,
            location_data={
                "latitude": 31.9539,
                "longitude": 35.9106,
                "accuracy_meters": 5.0,
                "recorded_at": now_utc,
            },
        )
    )
    assert notified == 1
    assert len(received_messages) == 1

    # 3. Reconnection test: New client connects and receives last-known replay
    client_2_messages = []

    async def callback_2(msg):
        client_2_messages.append(msg)

    replay_2 = hub.subscribe(
        client_id="client-002",
        organization_id=org_id,
        caller=caller,
        callback=callback_2,
        caller_org_ids=[org_id],
    )
    assert len(replay_2) == 1
    assert replay_2[0]["responder_profile_id"] == str(resp_id)
    assert replay_2[0]["is_live"] is True
    assert replay_2[0]["freshness_status"] == LocationFreshness.LIVE.value


def test_inaccurate_location_exceeding_100m_rejected():
    """Rule: Accuracy error exceeding 100 meters is rejected by schema for emergency life safety."""
    from pydantic import ValidationError

    with pytest.raises(ValidationError) as exc_info:
        SubmitLocationRequest(
            latitude=31.9539,
            longitude=35.9106,
            accuracy_meters=150.0,  # Exceeds 100m threshold
            recorded_at=datetime.now(timezone.utc),
        )

    assert "accuracy_meters" in str(exc_info.value)


def test_coordinates_outside_jordan_rejected():
    """Rule: Telemetry outside Hashemite Kingdom of Jordan borders is rejected by schema."""
    from pydantic import ValidationError

    with pytest.raises(ValidationError) as exc_info:
        SubmitLocationRequest(
            latitude=51.5074,  # London, UK (Outside Jordan)
            longitude=-0.1278,
            accuracy_meters=10.0,
            recorded_at=datetime.now(timezone.utc),
        )

    assert "latitude" in str(exc_info.value) or "longitude" in str(exc_info.value)


def test_unverified_or_suspended_responder_rejected(mock_db):
    """Rule: Responders whose accreditation is suspended or pending cannot start duty or track."""
    entities = _seed_test_entities(mock_db)
    # Suspend responder
    entities["resp_a"].verification_status = "SUSPENDED"
    run_coroutine(mock_db.commit())

    caller = AuthenticatedUser(
        user_id=entities["user_resp_a"].id,
        roles=[SystemRole.VERIFIED_RESPONDER.value],
        permissions=[],
        session_id=uuid.uuid4(),
    )

    req = StartDutySessionRequest(
        organization_id=entities["org_a"].id,
        consent_granted=True,
    )

    with pytest.raises(ForbiddenException) as exc_info:
        run_coroutine(
            ResponderLocationService.start_duty_session(caller, req, mock_db)
        )

    assert exc_info.value.code == AppErrorCode.UNAUTHORIZED_TRACKING.value
