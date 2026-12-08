"""Comprehensive Automated Security Test Suite for MED-RESCUE Authentication & Authorization.

Tests:
1. Registration abuse, cooldown limits, and phone format sanitization.
2. OTP brute-force attempts, lockout, and max attempt enforcement.
3. Expired OTP reuse, replay prevention, and invalidation.
4. Session invalidation on logout and revoked token rejection.
5. Access token expiration enforcement.
6. Refresh token rotation and replay attack emergency revocation.
7. Role escalation prevention and tampered token signature checks.
8. Cross-user data isolation.
9. Cross-organization tenant boundary enforcement.
10. Insecure direct object reference (IDOR) access control on incidents.
11. Unauthorized API endpoint access boundaries and header validation.
12. Sliding window endpoint rate limiting.
13. Password, token, and sensitive data non-exposure.
"""

import uuid
from contextlib import contextmanager
from datetime import UTC, datetime, timedelta

import pytest
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.errors import (
    AppErrorCode,
    ForbiddenException,
    RateLimitException,
    UnauthorizedException,
)
from app.core.rate_limit import rate_limiter
from app.core.security import (
    create_access_token,
    decode_token,
    hash_national_id,
    mask_national_id,
    normalize_jordan_phone,
)
from app.models.base import Base
from app.models.identity import Organization, OrganizationMember, User
from app.models.system import DeviceSession
from app.permissions.rbac import (
    AuthenticatedUser,
    SystemRole,
    get_current_user_claims,
    require_role,
    verify_incident_access,
    verify_organization_access,
)
from app.schemas.auth import (
    OtpRequestPayload,
    OtpVerifyPayload,
    RefreshTokenPayload,
)
from app.services.auth_service import AuthService


def run_coro(coro):
    """Executes coroutine synchronously using generator stepping protocol without OS loop."""
    try:
        coro.send(None)
    except StopIteration as exc:
        return exc.value


@contextmanager
def provide_test_db():
    """Provides an isolated in-memory SQLite session with all 32 tables created."""
    engine = create_engine("sqlite:///:memory:", echo=False)
    Base.metadata.create_all(engine)
    with Session(engine) as session:
        yield session
    engine.dispose()


@pytest.fixture(autouse=True)
def reset_rate_limits():
    """Resets rate limiter memory store between test executions."""
    rate_limiter.reset_all()
    yield
    rate_limiter.reset_all()


# ============================================================================
# 1. Registration Abuse & Phone Validation
# ============================================================================
def test_registration_abuse_and_cooldown():
    """Enforces cooldown between OTP requests and daily/window abuse limits."""
    phone = "+962791112233"
    client_ip = "192.168.1.100"
    payload = OtpRequestPayload(phone=phone)

    # 1st request should succeed
    res1 = run_coro(AuthService.request_otp(payload, client_ip))
    assert res1["status"] == "OTP_SENT"

    # Immediate 2nd request must fail with 429 RATE_LIMITED due to cooldown
    with pytest.raises(RateLimitException) as exc_info:
        run_coro(AuthService.request_otp(payload, client_ip))
    assert exc_info.value.code == AppErrorCode.RATE_LIMITED.value
    assert "retry_after_seconds" in exc_info.value.details


def test_invalid_phone_formats_rejected():
    """Rejects non-Jordanian phone numbers and malformed strings."""
    invalid_phones = [
        "+15551234567",  # US Number
        "+447911123456",  # UK Number
        "065551234",  # Jordan landline (not mobile)
        "not-a-phone",
        "0761234567",  # Invalid Jordan prefix (only 77, 78, 79 valid)
    ]
    for p in invalid_phones:
        with pytest.raises(ValueError):
            normalize_jordan_phone(p)


# ============================================================================
# 2. OTP Brute-Force Attempts & Lockout
# ============================================================================
def test_otp_brute_force_lockout():
    """Verifies that an attacker guessing OTP is permanently locked out after 3 attempts."""
    with provide_test_db() as db:
        phone = "+962791112233"
        client_ip = "10.0.0.1"
        run_coro(AuthService.request_otp(OtpRequestPayload(phone=phone), client_ip))

        # Attempt 1: Wrong OTP
        payload_bad = OtpVerifyPayload(
            phone=phone,
            otp="000000",
            device_fingerprint="device-fingerprint-attacker-1234",
        )
        with pytest.raises(UnauthorizedException) as exc1:
            run_coro(AuthService.verify_otp(payload_bad, db))
        assert exc1.value.code == AppErrorCode.INVALID_OTP.value
        assert exc1.value.details["attempts_remaining"] == 2

        # Attempt 2: Wrong OTP
        with pytest.raises(UnauthorizedException) as exc2:
            run_coro(AuthService.verify_otp(payload_bad, db))
        assert exc2.value.code == AppErrorCode.INVALID_OTP.value
        assert exc2.value.details["attempts_remaining"] == 1

        # Attempt 3: Wrong OTP -> MAX_ATTEMPTS_EXCEEDED
        with pytest.raises(UnauthorizedException) as exc3:
            run_coro(AuthService.verify_otp(payload_bad, db))
        assert exc3.value.code == AppErrorCode.MAX_ATTEMPTS_EXCEEDED.value

        # Attempt 4: Even with the CORRECT OTP code, verification must remain locked out!
        correct_otp = (
            settings.OTP_MOCK_DEV_CODE
            if (settings.DEBUG and settings.APP_ENV in ("local", "development"))
            else "123456"
        )
        payload_correct = OtpVerifyPayload(
            phone=phone,
            otp=correct_otp,
            device_fingerprint="device-fingerprint-attacker-1234",
        )
        with pytest.raises(UnauthorizedException) as exc4:
            run_coro(AuthService.verify_otp(payload_correct, db))
        assert exc4.value.code == AppErrorCode.MAX_ATTEMPTS_EXCEEDED.value


# ============================================================================
# 3. Expired OTP Reuse & Replay Prevention
# ============================================================================
def test_expired_otp_reuse():
    """Expired OTPs cannot be verified."""
    with provide_test_db() as db:
        phone = "+962781112233"
        client_ip = "10.0.0.2"
        run_coro(AuthService.request_otp(OtpRequestPayload(phone=phone), client_ip))

        # Simulate expiration by moving expires_at to the past
        record = rate_limiter.get_otp_record(phone)
        assert record is not None
        past_time = datetime.now(UTC) - timedelta(minutes=1)
        rate_limiter._otp_records[phone] = record._replace(expires_at=past_time)

        payload = OtpVerifyPayload(
            phone=phone,
            otp=settings.OTP_MOCK_DEV_CODE,
            device_fingerprint="device-fp-12345678",
        )
        with pytest.raises(UnauthorizedException) as exc:
            run_coro(AuthService.verify_otp(payload, db))
        assert exc.value.code == AppErrorCode.EXPIRED_OTP.value


def test_otp_replay_prevention():
    """Verifies that an OTP cannot be replayed after successful verification."""
    with provide_test_db() as db:
        phone = "+962771112233"
        client_ip = "10.0.0.3"
        run_coro(AuthService.request_otp(OtpRequestPayload(phone=phone), client_ip))

        payload = OtpVerifyPayload(
            phone=phone,
            otp=settings.OTP_MOCK_DEV_CODE,
            device_fingerprint="device-fp-replay-1234",
        )

        # 1st verification succeeds
        res = run_coro(AuthService.verify_otp(payload, db))
        assert res.access_token is not None

        # Replay: 2nd verification with the exact same valid code MUST fail
        with pytest.raises(UnauthorizedException) as exc:
            run_coro(AuthService.verify_otp(payload, db))
        assert exc.value.code == AppErrorCode.EXPIRED_OTP.value


# ============================================================================
# 4. Session Invalidation & Logout
# ============================================================================
def test_session_invalidation_on_logout():
    """Logging out revokes the device session; subsequent refresh requests fail."""
    with provide_test_db() as db:
        phone = "+962795556677"
        client_ip = "10.0.0.4"
        run_coro(AuthService.request_otp(OtpRequestPayload(phone=phone), client_ip))
        auth_res = run_coro(
            AuthService.verify_otp(
                OtpVerifyPayload(
                    phone=phone,
                    otp=settings.OTP_MOCK_DEV_CODE,
                    device_fingerprint="device-fp-logout-1",
                ),
                db,
            )
        )

        # Decode refresh token to get session_id
        claims = decode_token(auth_res.refresh_token, expected_type="refresh")
        session_id = uuid.UUID(claims["session_id"])

        # Perform logout
        run_coro(AuthService.logout(session_id, db))

        # Verify session is revoked in database
        stmt = select(DeviceSession).where(DeviceSession.id == session_id)
        session = db.execute(stmt).scalar_one()
        assert session.is_revoked is True

        # Attempting to refresh with the revoked session must fail
        refresh_payload = RefreshTokenPayload(
            refresh_token=auth_res.refresh_token,
            device_fingerprint="device-fp-logout-1",
        )
        with pytest.raises(UnauthorizedException) as exc:
            run_coro(AuthService.refresh_tokens(refresh_payload, db))
        assert exc.value.code == AppErrorCode.TOKEN_REPLAY_DETECTED.value


# ============================================================================
# 5. Token Expiration Enforcement
# ============================================================================
def test_expired_access_token_rejected():
    """Access tokens past their expiration timestamp are rejected."""
    user_id = str(uuid.uuid4())
    session_id = str(uuid.uuid4())
    expired_token = create_access_token(
        user_id=user_id,
        roles=["citizen"],
        permissions=[],
        session_id=session_id,
        expires_delta=timedelta(seconds=-10),  # Expired 10 seconds ago
    )

    with pytest.raises(UnauthorizedException) as exc:
        decode_token(expired_token, expected_type="access")
    assert exc.value.code == AppErrorCode.TOKEN_EXPIRED.value


def test_valid_access_token_accepted():
    """Unexpired access token decodes cleanly."""
    user_id = str(uuid.uuid4())
    session_id = str(uuid.uuid4())
    valid_token = create_access_token(
        user_id=user_id,
        roles=["citizen"],
        permissions=[],
        session_id=session_id,
        expires_delta=timedelta(minutes=15),
    )
    claims = decode_token(valid_token, expected_type="access")
    assert claims["sub"] == user_id
    assert claims["roles"] == ["citizen"]


# ============================================================================
# 6. Refresh Token Rotation & Replay Attack Defense
# ============================================================================
def test_refresh_token_rotation_and_replay_detection():
    """Verifies refresh token rotation. Replaying an old token revokes all user sessions."""
    with provide_test_db() as db:
        phone = "+962798889900"
        client_ip = "10.0.0.6"
        run_coro(AuthService.request_otp(OtpRequestPayload(phone=phone), client_ip))
        auth1 = run_coro(
            AuthService.verify_otp(
                OtpVerifyPayload(
                    phone=phone,
                    otp=settings.OTP_MOCK_DEV_CODE,
                    device_fingerprint="fp-rotation-test",
                ),
                db,
            )
        )

        t1_refresh = auth1.refresh_token

        # Step 1: Legitimate rotation -> Token 1 used to obtain Token 2
        refresh_payload = RefreshTokenPayload(
            refresh_token=t1_refresh, device_fingerprint="fp-rotation-test"
        )
        auth2 = run_coro(AuthService.refresh_tokens(refresh_payload, db))
        t2_refresh = auth2.refresh_token
        assert t1_refresh != t2_refresh

        # Step 2: Malicious Actor replays Token 1 (already rotated)
        replay_payload = RefreshTokenPayload(
            refresh_token=t1_refresh, device_fingerprint="fp-rotation-test"
        )
        with pytest.raises(UnauthorizedException) as exc:
            run_coro(AuthService.refresh_tokens(replay_payload, db))
        assert exc.value.code == AppErrorCode.TOKEN_REPLAY_DETECTED.value

        # Step 3: Replay attack triggered EMERGENCY REVOCATION of all active sessions!
        # Even Token 2 must now be revoked!
        t2_payload = RefreshTokenPayload(
            refresh_token=t2_refresh, device_fingerprint="fp-rotation-test"
        )
        with pytest.raises(UnauthorizedException) as exc2:
            run_coro(AuthService.refresh_tokens(t2_payload, db))
        assert exc2.value.code == AppErrorCode.TOKEN_REPLAY_DETECTED.value


# ============================================================================
# 7. Role Escalation Prevention
# ============================================================================
def test_role_escalation_guard():
    """Citizens cannot access responder or system_admin role protected functions."""
    citizen_user = AuthenticatedUser(
        user_id=uuid.uuid4(),
        roles=[SystemRole.CITIZEN.value],
        permissions=[],
        session_id=uuid.uuid4(),
    )

    # Calling responder role guard with citizen principal fails with 403 Forbidden
    responder_guard = require_role(SystemRole.VERIFIED_RESPONDER)
    with pytest.raises(ForbiddenException) as exc:
        run_coro(responder_guard(current_user=citizen_user))
    assert exc.value.code == AppErrorCode.FORBIDDEN.value

    # Calling admin role guard with citizen principal fails with 403 Forbidden
    admin_guard = require_role(SystemRole.SYSTEM_ADMIN)
    with pytest.raises(ForbiddenException) as exc2:
        run_coro(admin_guard(current_user=citizen_user))
    assert exc2.value.code == AppErrorCode.FORBIDDEN.value


def test_tampered_jwt_signature_rejected():
    """Attacker modifying JWT payload to inject 'system_admin' role fails signature check."""
    user_id = str(uuid.uuid4())
    session_id = str(uuid.uuid4())
    token = create_access_token(
        user_id=user_id, roles=["citizen"], permissions=[], session_id=session_id
    )

    # Tamper with token payload (swap 'citizen' with 'system_admin' in base64)
    parts = token.split(".")
    tampered_token = (
        f"{parts[0]}.eyJzdWIiOiJ7dXNlcl9pZH0iLCJyb2xlcyI6WyJzeXN0ZW1fYWRtaW4iXX0.{parts[2]}"
    )

    with pytest.raises(UnauthorizedException) as exc:
        decode_token(tampered_token, expected_type="access")
    assert exc.value.code == AppErrorCode.TOKEN_INVALID.value


# ============================================================================
# 8. Cross-Organization Multi-Tenant Boundary Enforcement
# ============================================================================
def test_cross_organization_access_blocked():
    """Tenant isolation: Admin of Org A cannot access private data of Org B."""
    with provide_test_db() as db:
        org_a = Organization(
            name_ar="مستشفى أ", name_en="Hospital A", org_type="PRIVATE_HOSPITAL", code="HOSP_A"
        )
        org_b = Organization(
            name_ar="مستشفى ب", name_en="Hospital B", org_type="PRIVATE_HOSPITAL", code="HOSP_B"
        )
        db.add_all([org_a, org_b])
        db.flush()

        user_a = User(phone="+962791110001", preferred_locale="ar")
        db.add(user_a)
        db.flush()

        # User A is member of Org A ONLY
        member_a = OrganizationMember(
            organization_id=org_a.id, user_id=user_a.id, membership_role="ADMIN"
        )
        db.add(member_a)
        db.commit()

        principal_a = AuthenticatedUser(
            user_id=user_a.id,
            roles=[SystemRole.ORG_ADMIN.value],
            permissions=[],
            session_id=uuid.uuid4(),
        )

        # Accessing Org A succeeds
        membership = run_coro(verify_organization_access(org_a.id, principal_a, db))
        assert membership.organization_id == org_a.id

        # Accessing Org B MUST FAIL with CROSS_TENANT_ACCESS_DENIED
        with pytest.raises(ForbiddenException) as exc:
            run_coro(verify_organization_access(org_b.id, principal_a, db))
        assert exc.value.code == AppErrorCode.CROSS_TENANT_ACCESS_DENIED.value


def test_system_admin_cross_tenant_operational_override():
    """System Administrator possesses global operational override across organizations."""
    with provide_test_db() as db:
        org = Organization(
            name_ar="مستشفى ج", name_en="Hospital C", org_type="MINISTRY_OF_HEALTH", code="HOSP_C"
        )
        db.add(org)
        db.commit()

        admin_principal = AuthenticatedUser(
            user_id=uuid.uuid4(),
            roles=[SystemRole.SYSTEM_ADMIN.value],
            permissions=[],
            session_id=uuid.uuid4(),
        )

        membership = run_coro(verify_organization_access(org.id, admin_principal, db))
        assert membership.organization_id == org.id


# ============================================================================
# 9. Insecure Direct Object Reference (IDOR) on Incidents
# ============================================================================
def test_idor_incident_access_control():
    """IDOR Protection: Citizens and responders cannot access unassigned incidents."""
    citizen_1_id = uuid.uuid4()
    citizen_2_id = uuid.uuid4()
    responder_1_profile_id = uuid.uuid4()
    responder_2_profile_id = uuid.uuid4()

    # Principal 1: Citizen 1
    principal_citizen_1 = AuthenticatedUser(
        user_id=citizen_1_id,
        roles=[SystemRole.CITIZEN.value],
        permissions=[],
        session_id=uuid.uuid4(),
    )

    # Principal 2: Citizen 2
    principal_citizen_2 = AuthenticatedUser(
        user_id=citizen_2_id,
        roles=[SystemRole.CITIZEN.value],
        permissions=[],
        session_id=uuid.uuid4(),
    )

    # Principal 3: Responder 2 (not assigned)
    principal_responder_2 = AuthenticatedUser(
        user_id=uuid.uuid4(),
        roles=[SystemRole.VERIFIED_RESPONDER.value],
        permissions=[],
        session_id=uuid.uuid4(),
    )

    # Incident belongs to Citizen 1, assigned to Responder 1
    incident_citizen = citizen_1_id
    incident_assigned_responder = responder_1_profile_id

    # 1. Citizen 1 viewing their own incident -> ALLOWED
    verify_incident_access(
        incident_citizen_id=incident_citizen,
        incident_responder_profile_id=incident_assigned_responder,
        caller=principal_citizen_1,
    )

    # 2. Citizen 2 attempting to view Citizen 1's incident -> IDOR BLOCKED
    with pytest.raises(ForbiddenException) as exc1:
        verify_incident_access(
            incident_citizen_id=incident_citizen,
            incident_responder_profile_id=incident_assigned_responder,
            caller=principal_citizen_2,
        )
    assert exc1.value.code == AppErrorCode.IDOR_ACCESS_DENIED.value

    # 3. Responder 2 (unassigned) attempting to view incident -> IDOR BLOCKED
    with pytest.raises(ForbiddenException) as exc2:
        verify_incident_access(
            incident_citizen_id=incident_citizen,
            incident_responder_profile_id=incident_assigned_responder,
            caller=principal_responder_2,
            caller_responder_profile_id=responder_2_profile_id,
        )
    assert exc2.value.code == AppErrorCode.IDOR_ACCESS_DENIED.value

    # 4. Assigned Responder 1 viewing incident -> ALLOWED
    principal_responder_1 = AuthenticatedUser(
        user_id=uuid.uuid4(),
        roles=[SystemRole.VERIFIED_RESPONDER.value],
        permissions=[],
        session_id=uuid.uuid4(),
    )
    verify_incident_access(
        incident_citizen_id=incident_citizen,
        incident_responder_profile_id=incident_assigned_responder,
        caller=principal_responder_1,
        caller_responder_profile_id=responder_1_profile_id,
    )


# ============================================================================
# 10. Unauthorized API Calls & Header Validation
# ============================================================================
def test_missing_and_malformed_auth_headers():
    """Validates rejection of missing, bad format, or empty authorization headers."""
    # Missing header
    with pytest.raises(UnauthorizedException) as exc1:
        run_coro(get_current_user_claims(authorization=None))
    assert exc1.value.code == AppErrorCode.UNAUTHORIZED.value

    # Bad format (not Bearer)
    with pytest.raises(UnauthorizedException) as exc2:
        run_coro(get_current_user_claims(authorization="Basic dXNlcjpwYXNz"))
    assert exc2.value.code == AppErrorCode.TOKEN_INVALID.value

    # Empty token string
    with pytest.raises(UnauthorizedException) as exc3:
        run_coro(get_current_user_claims(authorization="Bearer"))
    assert exc3.value.code == AppErrorCode.TOKEN_INVALID.value


# ============================================================================
# 11. Rate Limiting Enforcement
# ============================================================================
def test_sliding_window_rate_limiting():
    """Validates sliding window rate limiter triggers on rapid bursts."""
    key = "api_test_rate_limit_key"
    for _ in range(5):
        rate_limiter.check_endpoint_rate_limit(key, max_requests=5, window_seconds=60)

    # 6th request exceeds limit
    with pytest.raises(RateLimitException) as exc:
        rate_limiter.check_endpoint_rate_limit(key, max_requests=5, window_seconds=60)
    assert exc.value.code == AppErrorCode.RATE_LIMITED.value


# ============================================================================
# 12. Password, Token & Sensitive Data Non-Exposure
# ============================================================================
def test_zero_exposure_of_passwords_and_hashes():
    """Verifies that user profile summaries and tokens NEVER expose password hashes or raw secrets."""
    with provide_test_db() as db:
        phone = "+962791239999"
        run_coro(AuthService.request_otp(OtpRequestPayload(phone=phone), "10.0.0.99"))
        auth_res = run_coro(
            AuthService.verify_otp(
                OtpVerifyPayload(
                    phone=phone,
                    otp=settings.OTP_MOCK_DEV_CODE,
                    device_fingerprint="fp-privacy-test",
                ),
                db,
            )
        )

        profile_dict = auth_res.user.model_dump()
        assert "password_hash" not in profile_dict
        assert "password" not in profile_dict
        assert "refresh_token_hash" not in profile_dict

        # Verify responder national ID masking
        raw_national_id = "9901012345"
        masked = mask_national_id(raw_national_id)
        hashed = hash_national_id(raw_national_id)

        assert masked == "******2345"
        assert raw_national_id not in masked
        assert len(hashed) == 64  # SHA-256 hex length
        assert raw_national_id not in hashed
