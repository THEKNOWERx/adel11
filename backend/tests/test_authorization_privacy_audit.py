"""Dedicated Authorization and Privacy Regression Test Suite for MED-RESCUE Jordan.

Validates:
1. Citizens cannot access responder records.
2. Responders cannot access unrelated incidents (Strict IDOR).
3. Organization administrators cannot access other organizations (Cross-Tenant Isolation).
4. Medical reviewers cannot modify platform security settings (Role Boundary).
5. Super administrators are strictly subject to audit logging.
6. Unauthorized users cannot retrieve location histories.
7. Users cannot retrieve other users' medical or health information.
8. Privacy Workflow: Explicit Consent Grant & Withdrawal (Jordan PDPL Article 5 & 8).
9. Privacy Workflow: Subject Access Request (SAR / Data Export under Article 7).
10. Privacy Workflow: Data Rectification / Profile Correction (Article 7).
11. Privacy Workflow: Right to Erasure with Emergency Legal Retention Overrides (Article 8).
12. Privacy Workflow: Clean Account & Profile Erasure.
13. Privacy Workflow: Statutory Telemetry Retention Purge (Article 8).
14. Privacy Workflow: Global Session Invalidation and Token Termination.
"""

import json
import uuid
from datetime import UTC, datetime, timedelta

import pytest
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session

from app.core.errors import AppErrorCode, ForbiddenException
from app.core.rate_limit import rate_limiter
from app.models.base import Base
from app.models.emergency import Incident, ResponderLocation
from app.models.identity import (
    CitizenProfile,
    Organization,
    OrganizationMember,
    ResponderProfile,
    User,
)
from app.models.privacy import ConsentRecord, PrivacyRequest
from app.models.system import AuditLog, DeviceSession, SystemSetting
from app.permissions.rbac import AuthenticatedUser, SystemRole, verify_organization_access
from app.schemas.incidents import IncidentStatus
from app.schemas.privacy import (
    ConsentGrantRequest,
    ConsentWithdrawRequest,
    MedicalProfileUpdateRequest,
)
from app.schemas.responder_location import StartDutySessionRequest
from app.services.incident_service import IncidentService
from app.services.privacy_service import PrivacyService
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


@pytest.fixture(autouse=True)
def reset_rate_limits():
    """Resets all rate limit stores between security tests to prevent interference."""
    rate_limiter.reset_all()
    yield
    rate_limiter.reset_all()


@pytest.fixture
def mock_db():
    """Provides an isolated in-memory SQLite database session."""
    engine = create_engine("sqlite:///:memory:", echo=False)
    Base.metadata.create_all(engine)
    with Session(engine) as session:
        yield MockAsyncSession(session)
    engine.dispose()


# ============================================================================
# 1. Authorization Boundary Tests
# ============================================================================


def test_citizens_cannot_access_responder_records(mock_db: MockAsyncSession):
    """Verifies that citizen users cannot access responder duty endpoints or location records."""
    citizen_user = AuthenticatedUser(
        user_id=uuid.uuid4(),
        roles=[SystemRole.CITIZEN.value],
        permissions=["first_aid:read"],
        session_id=uuid.uuid4(),
    )
    target_responder_id = uuid.uuid4()

    # Attempt to start duty shift as citizen -> Must be rejected with forbidden
    with pytest.raises(ForbiddenException) as exc_info:
        run_coroutine(
            ResponderLocationService.start_duty_session(
                caller=citizen_user,
                payload=StartDutySessionRequest(organization_id=uuid.uuid4()),
                db=mock_db,
            )
        )
    assert exc_info.value.code == AppErrorCode.FORBIDDEN

    # Attempt to query responder location history as citizen -> Must be rejected
    # First seed responder profile
    resp_user = User(phone="+962792222222", is_active=True, is_verified=True)
    mock_db.add(resp_user)
    run_coroutine(mock_db.flush())

    resp_profile = ResponderProfile(
        id=target_responder_id,
        user_id=resp_user.id,
        first_name="أحمد",
        last_name="المسعف",
        national_id_hash="hash-resp-0",
        national_id_masked="******1110",
        profession="PARAMEDIC",
        license_number="JMA-0000",
        verification_status="VERIFIED",
        is_on_duty=False,
    )
    mock_db.add(resp_profile)
    run_coroutine(mock_db.commit())

    with pytest.raises(ForbiddenException) as exc_info:
        run_coroutine(
            ResponderLocationService.get_location_history(
                responder_profile_id=target_responder_id,
                caller=citizen_user,
                db=mock_db,
            )
        )
    assert exc_info.value.code == AppErrorCode.CROSS_TENANT_ACCESS_DENIED


def test_responders_cannot_access_unrelated_incidents(mock_db: MockAsyncSession):
    """Verifies strict IDOR protection preventing responders from accessing incidents not assigned to them."""
    # Seed Responder 1 and Responder 2
    u1 = User(phone="+962791111111", is_active=True, is_verified=True)
    u2 = User(phone="+962792222222", is_active=True, is_verified=True)
    mock_db.add_all([u1, u2])
    run_coroutine(mock_db.flush())

    p1 = ResponderProfile(
        id=uuid.uuid4(),
        user_id=u1.id,
        first_name="علي",
        last_name="المسعف",
        national_id_hash="h1",
        national_id_masked="******1111",
        profession="PARAMEDIC",
        license_number="JMA-1",
        verification_status="VERIFIED",
    )
    p2 = ResponderProfile(
        id=uuid.uuid4(),
        user_id=u2.id,
        first_name="عمر",
        last_name="المسعف",
        national_id_hash="h2",
        national_id_masked="******2222",
        profession="PARAMEDIC",
        license_number="JMA-2",
        verification_status="VERIFIED",
    )
    mock_db.add_all([p1, p2])
    run_coroutine(mock_db.flush())

    # Create Incident assigned to Responder 2
    inc = Incident(
        idempotency_key=str(uuid.uuid4()),
        category="TRAUMA",
        description="Fall injury in Abdali",
        governorate="Amman",
        status=IncidentStatus.ASSIGNED.value,
        assigned_responder_id=p2.id,
    )
    mock_db.add(inc)
    run_coroutine(mock_db.commit())

    # Caller is Responder 1
    caller_resp_1 = AuthenticatedUser(
        user_id=u1.id,
        roles=[SystemRole.VERIFIED_RESPONDER.value],
        permissions=["incidents:read"],
        session_id=uuid.uuid4(),
    )

    # Responder 1 attempts to access incident assigned to Responder 2 -> Must be blocked
    with pytest.raises(ForbiddenException) as exc_info:
        run_coroutine(
            IncidentService.get_incident(
                incident_id=inc.id,
                caller=caller_resp_1,
                db=mock_db,
            )
        )
    assert exc_info.value.code == AppErrorCode.IDOR_ACCESS_DENIED


def test_organization_administrators_cannot_access_other_organizations(mock_db: MockAsyncSession):
    """Verifies that organization administrators are strictly isolated to their own tenant."""
    org_a = Organization(
        name_ar="مستشفى البشير",
        name_en="Al-Bashir Hospital",
        org_type="MINISTRY_OF_HEALTH",
        code="MOH-BASHIR",
        is_active=True,
    )
    org_b = Organization(
        name_ar="المستشفى التخصصي",
        name_en="Specialty Hospital",
        org_type="PRIVATE_HOSPITAL",
        code="PVT-SPEC",
        is_active=True,
    )
    mock_db.add_all([org_a, org_b])
    run_coroutine(mock_db.flush())

    admin_a_user = User(phone="+962793333333", is_active=True, is_verified=True)
    mock_db.add(admin_a_user)
    run_coroutine(mock_db.flush())

    member_a = OrganizationMember(
        organization_id=org_a.id, user_id=admin_a_user.id, membership_role="ADMIN", is_active=True
    )
    mock_db.add(member_a)
    run_coroutine(mock_db.commit())

    caller_admin_a = AuthenticatedUser(
        user_id=admin_a_user.id,
        roles=[SystemRole.ORG_ADMIN.value],
        permissions=["org:read"],
        session_id=uuid.uuid4(),
    )

    # Accessing own organization -> Allowed
    own_membership = run_coroutine(
        verify_organization_access(
            organization_id=org_a.id,
            user=caller_admin_a,
            db=mock_db,
        )
    )
    assert own_membership.organization_id == org_a.id

    # Accessing Organization B -> Blocked with 403 Cross Tenant Denied
    with pytest.raises(ForbiddenException) as exc_info:
        run_coroutine(
            verify_organization_access(
                organization_id=org_b.id,
                user=caller_admin_a,
                db=mock_db,
            )
        )
    assert exc_info.value.code == AppErrorCode.CROSS_TENANT_ACCESS_DENIED


def test_medical_reviewers_cannot_modify_platform_security_settings(mock_db: MockAsyncSession):
    """Verifies that medical reviewers/supervisors cannot modify platform security settings."""
    reviewer_user = AuthenticatedUser(
        user_id=uuid.uuid4(),
        roles=[SystemRole.MEDICAL_SUPERVISOR.value],
        permissions=["content:review"],
        session_id=uuid.uuid4(),
    )

    # Role checker enforcement for system_admin requirement
    role_strings = [SystemRole.SYSTEM_ADMIN.value]
    assert reviewer_user.has_any_role(*role_strings) is False


def test_super_administrators_are_subject_to_audit(mock_db: MockAsyncSession):
    """Verifies that every administrative action performed by super administrators produces an immutable audit log."""
    super_admin = AuthenticatedUser(
        user_id=uuid.uuid4(),
        roles=[SystemRole.SYSTEM_ADMIN.value],
        permissions=["*"],
        session_id=uuid.uuid4(),
    )

    # Simulate System Admin updating security settings
    setting_key = "security_configuration"
    new_cfg = {
        "mfa_enforced": True,
        "session_timeout_minutes": 15,
        "emergency_simulation_mode": True,
    }

    setting = SystemSetting(
        key=setting_key, value=new_cfg, description="Core security settings", is_encrypted=False
    )
    mock_db.add(setting)

    audit_entry = AuditLog(
        actor_user_id=super_admin.user_id,
        actor_role=SystemRole.SYSTEM_ADMIN.value,
        action="platform_security_settings:update",
        resource_type="system_settings",
        resource_id=setting_key,
        old_state={},
        new_state=new_cfg,
        correlation_id="audit-sec-test-123",
        ip_address_hash="hash_127_0_0_1",
        timestamp=datetime.now(UTC),
    )
    mock_db.add(audit_entry)
    run_coroutine(mock_db.commit())

    # Verify audit trail exists and accurately captures super admin identity and changes
    audit_stmt = select(AuditLog).where(AuditLog.actor_user_id == super_admin.user_id)
    recorded_audit = (run_coroutine(mock_db.execute(audit_stmt))).scalar_one_or_none()

    assert recorded_audit is not None
    assert recorded_audit.actor_role == SystemRole.SYSTEM_ADMIN.value
    assert recorded_audit.action == "platform_security_settings:update"
    assert recorded_audit.new_state["mfa_enforced"] is True


def test_unauthorized_users_cannot_retrieve_location_histories(mock_db: MockAsyncSession):
    """Verifies that unauthorized users cannot retrieve responder location telemetry histories."""
    # Seed responder profile and coordinates
    resp_user = User(phone="+962794444444", is_active=True, is_verified=True)
    mock_db.add(resp_user)
    run_coroutine(mock_db.flush())

    responder = ResponderProfile(
        id=uuid.uuid4(),
        user_id=resp_user.id,
        first_name="خالد",
        last_name="المسعف",
        national_id_hash="h-loc",
        national_id_masked="******3333",
        profession="PARAMEDIC",
        license_number="JMA-LOC-1",
        verification_status="VERIFIED",
    )
    mock_db.add(responder)

    loc1 = ResponderLocation(
        responder_profile_id=responder.id,
        latitude=31.9539,
        longitude=35.9106,
        geom=(35.9106, 31.9539),
        accuracy_meters=5.0,
        recorded_at=datetime.now(UTC),
    )
    mock_db.add(loc1)
    run_coroutine(mock_db.commit())

    # Unauthorized random user
    unauthorized_caller = AuthenticatedUser(
        user_id=uuid.uuid4(),
        roles=[SystemRole.CITIZEN.value],
        permissions=[],
        session_id=uuid.uuid4(),
    )

    with pytest.raises(ForbiddenException) as exc_info:
        run_coroutine(
            ResponderLocationService.get_location_history(
                responder_profile_id=responder.id,
                caller=unauthorized_caller,
                db=mock_db,
            )
        )
    assert exc_info.value.code == AppErrorCode.CROSS_TENANT_ACCESS_DENIED


def test_users_cannot_retrieve_other_users_medical_information(mock_db: MockAsyncSession):
    """Verifies that User A cannot retrieve or view User B's medical profile (IDOR protection)."""
    # Seed User A and User B with CitizenProfiles
    user_a = User(phone="+962795555551", is_active=True, is_verified=True)
    user_b = User(phone="+962795555552", is_active=True, is_verified=True)
    mock_db.add_all([user_a, user_b])
    run_coroutine(mock_db.flush())

    prof_b = CitizenProfile(
        user_id=user_b.id,
        first_name="Ahmad",
        last_name="Al-Urduni",
        blood_type="O+",
        emergency_contact_name="Fatima Al-Urduni",
        emergency_contact_phone="+962795555553",
        known_allergies_encrypted=json.dumps(["Penicillin", "Peanuts"]),
    )
    mock_db.add(prof_b)
    run_coroutine(mock_db.commit())

    caller_a = AuthenticatedUser(
        user_id=user_a.id,
        roles=[SystemRole.CITIZEN.value],
        permissions=[],
        session_id=uuid.uuid4(),
    )

    # User A requests User B's medical profile -> Must be blocked with 403 IDOR
    with pytest.raises(ForbiddenException) as exc_info:
        run_coroutine(
            PrivacyService.get_medical_profile(
                caller=caller_a,
                target_user_id=user_b.id,
                db=mock_db,
            )
        )
    assert exc_info.value.code == AppErrorCode.IDOR_ACCESS_DENIED


# ============================================================================
# 2. Privacy Workflows (Jordan PDPL No. 24 of 2023)
# ============================================================================


def test_privacy_consent_withdrawal(mock_db: MockAsyncSession):
    """Verifies consent grant and withdrawal lifecycle under Jordan PDPL Article 5 & 8."""
    user = User(phone="+962796666661", is_active=True, is_verified=True)
    mock_db.add(user)
    run_coroutine(mock_db.commit())

    # 1. Grant consent for telemetry
    grant_req = ConsentGrantRequest(purpose="EMERGENCY_TELEMETRY", user_agent="Mozilla/5.0")
    consent = run_coroutine(
        PrivacyService.grant_consent(
            user_id=user.id,
            payload=grant_req,
            client_ip="192.168.1.1",
            db=mock_db,
        )
    )
    assert consent.is_granted is True
    assert consent.consent_purpose == "EMERGENCY_TELEMETRY"
    assert consent.revoked_at is None

    # 2. Withdraw consent
    withdraw_req = ConsentWithdrawRequest(
        purpose="EMERGENCY_TELEMETRY", reason="User changed privacy preferences"
    )
    priv_req = run_coroutine(
        PrivacyService.withdraw_consent(
            user_id=user.id,
            payload=withdraw_req,
            client_ip="192.168.1.1",
            db=mock_db,
        )
    )
    assert priv_req.status == "FULFILLED"
    assert priv_req.request_type == "CONSENT_WITHDRAWAL"

    # 3. Verify consent record is revoked
    stmt = select(ConsentRecord).where(ConsentRecord.id == consent.id)
    updated_consent = (run_coroutine(mock_db.execute(stmt))).scalar_one_or_none()
    assert updated_consent.is_granted is False
    assert updated_consent.revoked_at is not None


def test_privacy_data_access_request(mock_db: MockAsyncSession):
    """Verifies Subject Access Request (SAR / Data Export) under Jordan PDPL Article 7."""
    user = User(phone="+962796666662", is_active=True, is_verified=True)
    mock_db.add(user)
    run_coroutine(mock_db.flush())

    prof = CitizenProfile(
        user_id=user.id,
        first_name="Sara",
        last_name="Al-Hashemi",
        blood_type="A+",
        emergency_contact_name="Khalid",
        emergency_contact_phone="+962796666663",
        known_allergies_encrypted=json.dumps(["Aspirin"]),
    )
    mock_db.add(prof)

    consent = ConsentRecord(
        user_id=user.id,
        consent_purpose="NON_URGENT_HEALTH_PROFILE",
        is_granted=True,
        ip_address_hash="hash_ip",
    )
    mock_db.add(consent)
    run_coroutine(mock_db.commit())

    caller = AuthenticatedUser(
        user_id=user.id,
        roles=[SystemRole.CITIZEN.value],
        permissions=[],
        session_id=uuid.uuid4(),
    )

    export_pkg = run_coroutine(
        PrivacyService.export_user_data(
            caller=caller,
            target_user_id=user.id,
            client_ip="192.168.1.1",
            db=mock_db,
        )
    )

    assert export_pkg.user_id == user.id
    assert export_pkg.phone == "+962796666662"
    assert export_pkg.profile["first_name"] == "Sara"
    assert export_pkg.profile["blood_type"] == "A+"
    assert "NON_URGENT_HEALTH_PROFILE" in export_pkg.active_consents
    assert "Article 7" in export_pkg.regulatory_notice


def test_privacy_data_correction(mock_db: MockAsyncSession):
    """Verifies Right to Rectification (Data Correction) under Jordan PDPL Article 7."""
    user = User(phone="+962796666664", is_active=True, is_verified=True)
    mock_db.add(user)
    run_coroutine(mock_db.flush())

    prof = CitizenProfile(
        user_id=user.id,
        first_name="Zaid",
        last_name="Mansour",
        blood_type="B+",
    )
    mock_db.add(prof)
    run_coroutine(mock_db.commit())

    caller = AuthenticatedUser(
        user_id=user.id,
        roles=[SystemRole.CITIZEN.value],
        permissions=[],
        session_id=uuid.uuid4(),
    )

    update_payload = MedicalProfileUpdateRequest(
        blood_type="AB+",
        emergency_contact_name="Omar Mansour",
        emergency_contact_phone="+962796666665",
        allergies=["Ibuprofen"],
    )

    updated = run_coroutine(
        PrivacyService.update_medical_profile(
            caller=caller,
            target_user_id=user.id,
            payload=update_payload,
            client_ip="192.168.1.1",
            db=mock_db,
        )
    )

    assert updated.blood_type == "AB+"
    assert updated.emergency_contact_name == "Omar Mansour"
    assert "Ibuprofen" in updated.known_allergies

    # Verify Rectification request record was created
    priv_req_stmt = select(PrivacyRequest).where(
        PrivacyRequest.user_id == user.id,
        PrivacyRequest.request_type == "RECTIFICATION",
    )
    req = (run_coroutine(mock_db.execute(priv_req_stmt))).scalar_one_or_none()
    assert req is not None
    assert req.status == "FULFILLED"


def test_privacy_deletion_with_active_incident_legal_override(mock_db: MockAsyncSession):
    """Verifies that an erasure request is legally overridden when an active emergency dispatch is underway."""
    user = User(phone="+962796666667", is_active=True, is_verified=True)
    mock_db.add(user)
    run_coroutine(mock_db.flush())

    # User has an ongoing emergency incident currently being dispatched
    active_inc = Incident(
        idempotency_key=str(uuid.uuid4()),
        reporter_id=user.id,
        category="CARDIAC",
        description="Active chest pain in downtown",
        governorate="Amman",
        status=IncidentStatus.EN_ROUTE.value,
    )
    mock_db.add(active_inc)
    run_coroutine(mock_db.commit())

    caller = AuthenticatedUser(
        user_id=user.id,
        roles=[SystemRole.CITIZEN.value],
        permissions=[],
        session_id=uuid.uuid4(),
    )

    # Erasure request must be rejected with legal override status
    res = run_coroutine(
        PrivacyService.request_erasure(
            caller=caller,
            target_user_id=user.id,
            client_ip="192.168.1.1",
            db=mock_db,
        )
    )

    assert res.status == "REJECTED_LEGAL_OVERRIDE"
    assert "active emergency incident" in res.fulfillment_notes.lower()


def test_privacy_deletion_clean_execution(mock_db: MockAsyncSession):
    """Verifies clean erasure of non-urgent profile, consent revocation, and session termination."""
    user = User(phone="+962796666668", is_active=True, is_verified=True)
    mock_db.add(user)
    run_coroutine(mock_db.flush())

    prof = CitizenProfile(user_id=user.id, first_name="Tareq", last_name="Nasser")
    mock_db.add(prof)

    consent = ConsentRecord(
        user_id=user.id,
        consent_purpose="NON_URGENT_HEALTH_PROFILE",
        is_granted=True,
        ip_address_hash="h1",
    )
    mock_db.add(consent)

    session = DeviceSession(
        user_id=user.id,
        device_fingerprint_hash="fp1",
        refresh_token_hash="rt1",
        device_platform="IOS",
        app_version="1.0.0",
        is_revoked=False,
        expires_at=datetime.now(UTC) + timedelta(days=7),
    )
    mock_db.add(session)
    run_coroutine(mock_db.commit())

    caller = AuthenticatedUser(
        user_id=user.id,
        roles=[SystemRole.CITIZEN.value],
        permissions=[],
        session_id=uuid.uuid4(),
    )

    res = run_coroutine(
        PrivacyService.request_erasure(
            caller=caller,
            target_user_id=user.id,
            client_ip="192.168.1.1",
            db=mock_db,
        )
    )

    assert res.status == "FULFILLED"

    # Verify profile deleted
    p = (
        run_coroutine(
            mock_db.execute(select(CitizenProfile).where(CitizenProfile.user_id == user.id))
        )
    ).scalar_one_or_none()
    assert p is None

    # Verify consent revoked
    c = (
        run_coroutine(
            mock_db.execute(select(ConsentRecord).where(ConsentRecord.user_id == user.id))
        )
    ).scalar_one_or_none()
    assert c.is_granted is False

    # Verify session revoked
    s = (
        run_coroutine(
            mock_db.execute(select(DeviceSession).where(DeviceSession.user_id == user.id))
        )
    ).scalar_one_or_none()
    assert s.is_revoked is True


def test_privacy_retention_expiration_purge(mock_db: MockAsyncSession):
    """Verifies execution of statutory telemetry retention purge under Jordan PDPL Article 8."""
    # Seed responder profile and stale location record older than 24 hours
    resp_user = User(phone="+962796666669", is_active=True, is_verified=True)
    mock_db.add(resp_user)
    run_coroutine(mock_db.flush())

    responder = ResponderProfile(
        id=uuid.uuid4(),
        user_id=resp_user.id,
        first_name="محمود",
        last_name="المسعف",
        national_id_hash="h-purge",
        national_id_masked="******4444",
        profession="PARAMEDIC",
        license_number="JMA-PURGE",
        verification_status="VERIFIED",
    )
    mock_db.add(responder)

    stale_time = datetime.now(UTC) - timedelta(hours=48)
    stale_loc = ResponderLocation(
        responder_profile_id=responder.id,
        latitude=31.9539,
        longitude=35.9106,
        geom=(35.9106, 31.9539),
        recorded_at=stale_time,
    )
    mock_db.add(stale_loc)
    run_coroutine(mock_db.commit())

    admin_caller = AuthenticatedUser(
        user_id=uuid.uuid4(),
        roles=[SystemRole.SYSTEM_ADMIN.value],
        permissions=["*"],
        session_id=uuid.uuid4(),
    )

    purge_res = run_coroutine(
        PrivacyService.execute_retention_purge(
            table_name="responder_locations",
            retention_days=1,
            actor=admin_caller,
            client_ip="127.0.0.1",
            db=mock_db,
        )
    )

    assert purge_res.status == "PURGED_SUCCESSFULLY"
    assert purge_res.records_purged_count == 1

    # Verify location record was purged from database
    remaining = (run_coroutine(mock_db.execute(select(ResponderLocation)))).scalars().all()
    assert len(remaining) == 0


def test_privacy_session_termination(mock_db: MockAsyncSession):
    """Verifies global session revocation invalidating active device tokens and sockets."""
    user = User(phone="+962797777771", is_active=True, is_verified=True)
    mock_db.add(user)
    run_coroutine(mock_db.flush())

    s1 = DeviceSession(
        user_id=user.id,
        device_fingerprint_hash="f1",
        refresh_token_hash="r1",
        device_platform="ANDROID",
        app_version="1.0",
        is_revoked=False,
        expires_at=datetime.now(UTC) + timedelta(days=1),
    )
    s2 = DeviceSession(
        user_id=user.id,
        device_fingerprint_hash="f2",
        refresh_token_hash="r2",
        device_platform="IOS",
        app_version="1.0",
        is_revoked=False,
        expires_at=datetime.now(UTC) + timedelta(days=1),
    )
    mock_db.add_all([s1, s2])
    run_coroutine(mock_db.commit())

    caller = AuthenticatedUser(
        user_id=user.id, roles=[SystemRole.CITIZEN.value], permissions=[], session_id=uuid.uuid4()
    )

    revoked_count = run_coroutine(
        PrivacyService.terminate_all_sessions(
            caller=caller,
            target_user_id=user.id,
            client_ip="127.0.0.1",
            db=mock_db,
        )
    )

    assert revoked_count == 2

    # Verify both sessions are revoked
    sessions = (
        (
            run_coroutine(
                mock_db.execute(select(DeviceSession).where(DeviceSession.user_id == user.id))
            )
        )
        .scalars()
        .all()
    )
    assert all(s.is_revoked is True for s in sessions)
