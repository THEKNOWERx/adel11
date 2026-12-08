"""Authentication service implementing phone OTP, token lifecycle, and session security."""

import uuid
from datetime import UTC, datetime, timedelta

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.config import settings
from app.core.errors import (
    AppErrorCode,
    ForbiddenException,
    NotFoundException,
    UnauthorizedException,
)
from app.core.rate_limit import rate_limiter
from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    generate_otp_code,
    hash_token,
    normalize_jordan_phone,
)
from app.db.session import db_commit, db_execute, db_flush
from app.models.identity import Role, User, UserRole
from app.models.system import DeviceSession
from app.permissions.rbac import SystemRole
from app.schemas.auth import (
    AuthTokensResponse,
    OtpRequestPayload,
    OtpVerifyPayload,
    RefreshTokenPayload,
    UserProfileSummary,
)


class AuthService:
    """Manages secure registration, phone OTP lifecycle, session tokens, and rotation."""

    @staticmethod
    async def request_otp(
        payload: OtpRequestPayload,
        client_ip: str,
    ) -> dict[str, str]:
        """Validates phone, enforces rate limiting, generates OTP, and logs/stores mock OTP."""
        normalized_phone = normalize_jordan_phone(payload.phone)

        # 1. Rate limiting checks on IP and phone identifier
        rate_limiter.check_otp_request_rate_limit(f"ip:{client_ip}")
        rate_limiter.check_otp_request_rate_limit(f"phone:{normalized_phone}")

        # 2. OTP generation (use mock code in development/testing if configured)
        if settings.APP_ENV in ("local", "development"):
            otp_code = settings.OTP_MOCK_DEV_CODE
        else:
            otp_code = generate_otp_code(6)

        # 3. Securely hash OTP before caching/recording
        otp_hash = hash_token(otp_code)
        rate_limiter.record_otp_request(
            identifier=f"phone:{normalized_phone}",
            phone=normalized_phone,
            code_hash=otp_hash,
        )
        rate_limiter.record_otp_request(
            identifier=f"ip:{client_ip}",
            phone=normalized_phone,
            code_hash=otp_hash,
        )

        return {
            "phone": normalized_phone,
            "status": "OTP_SENT",
            "message": f"Verification code sent via {payload.channel}.",
        }

    @staticmethod
    async def verify_otp(
        payload: OtpVerifyPayload,
        db: AsyncSession,
    ) -> AuthTokensResponse:
        """Verifies OTP, handles brute-force protection, creates or retrieves user, issues tokens."""
        normalized_phone = normalize_jordan_phone(payload.phone)

        # 1. Retrieve OTP attempt record
        record = rate_limiter.get_otp_record(normalized_phone)
        if not record:
            raise UnauthorizedException(
                "No active verification code found for this phone number. Please request a new code.",
                code=AppErrorCode.INVALID_OTP,
            )

        # 2. Check brute-force attempts FIRST (lockout protection)
        if record.failed_attempts >= settings.OTP_MAX_ATTEMPTS:
            raise UnauthorizedException(
                "Maximum verification attempts exceeded. Code has been invalidated for security.",
                code=AppErrorCode.MAX_ATTEMPTS_EXCEEDED,
            )

        # 3. Check if OTP is already consumed (replay attack prevention)
        if record.is_used:
            raise UnauthorizedException(
                "Verification code has already been used. Please request a fresh code.",
                code=AppErrorCode.EXPIRED_OTP,
            )

        # 4. Check expiration
        now = datetime.now(UTC)
        if record.expires_at < now:
            raise UnauthorizedException(
                "Verification code has expired. Please request a new code.",
                code=AppErrorCode.EXPIRED_OTP,
            )

        # 5. Verify OTP hash
        presented_hash = hash_token(payload.otp)
        if presented_hash != record.code_hash:
            attempts = rate_limiter.record_failed_attempt(normalized_phone)
            remaining = max(0, settings.OTP_MAX_ATTEMPTS - attempts)
            if remaining == 0:
                raise UnauthorizedException(
                    "Maximum verification attempts exceeded. Code invalidated.",
                    code=AppErrorCode.MAX_ATTEMPTS_EXCEEDED,
                )
            raise UnauthorizedException(
                f"Invalid verification code. {remaining} attempt(s) remaining.",
                code=AppErrorCode.INVALID_OTP,
                details={"attempts_remaining": remaining},
            )

        # 6. Mark OTP as used immediately
        rate_limiter.mark_otp_used(normalized_phone)

        # 7. Find or create User
        stmt = (
            select(User)
            .options(
                selectinload(User.user_roles).selectinload(UserRole.role),
            )
            .where(User.phone == normalized_phone)
        )
        result = await db_execute(db, stmt)
        user = result.scalar_one_or_none()

        if not user:
            # Create new citizen user
            user = User(
                phone=normalized_phone,
                is_active=True,
                is_verified=True,
                preferred_locale=payload.preferred_locale
                if hasattr(payload, "preferred_locale")
                else "ar",
            )
            db.add(user)
            await db_flush(db)

            # Ensure 'citizen' role exists and assign
            role_stmt = select(Role).where(Role.name == SystemRole.CITIZEN.value)
            role_res = await db_execute(db, role_stmt)
            citizen_role = role_res.scalar_one_or_none()
            if not citizen_role:
                citizen_role = Role(
                    name=SystemRole.CITIZEN.value,
                    description="Standard citizen emergency caller and first aid navigator",
                )
                db.add(citizen_role)
                await db_flush(db)

            user_role = UserRole(user_id=user.id, role_id=citizen_role.id)
            db.add(user_role)
            await db_flush(db)

            # Re-fetch with loaded roles
            result = await db_execute(db, stmt)
            user = result.scalar_one()

        if not user.is_active:
            raise ForbiddenException(
                "Your account is inactive or suspended. Please contact support.",
                code=AppErrorCode.FORBIDDEN,
            )

        user.last_login_at = now

        # Extract roles
        user_roles = [ur.role.name for ur in user.user_roles if ur.role]
        if not user_roles:
            user_roles = [SystemRole.CITIZEN.value]

        # 8. Create DeviceSession and tokens
        session_id = uuid.uuid4()
        refresh_token = create_refresh_token(str(user.id), str(session_id))
        access_token = create_access_token(str(user.id), user_roles, [], str(session_id))

        refresh_hash = hash_token(refresh_token)
        device_fp_hash = hash_token(payload.device_fingerprint)

        device_session = DeviceSession(
            id=session_id,
            user_id=user.id,
            device_fingerprint_hash=device_fp_hash,
            refresh_token_hash=refresh_hash,
            device_platform=payload.device_platform,
            app_version=payload.app_version,
            is_revoked=False,
            expires_at=now + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS),
        )
        db.add(device_session)
        await db_commit(db)

        return AuthTokensResponse(
            access_token=access_token,
            refresh_token=refresh_token,
            token_type="Bearer",
            expires_in_seconds=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
            user=UserProfileSummary(
                id=str(user.id),
                phone=user.phone,
                preferred_locale=user.preferred_locale,
                is_active=user.is_active,
                is_verified=user.is_verified,
                roles=user_roles,
                permissions=[],
            ),
        )

    @staticmethod
    async def refresh_tokens(
        payload: RefreshTokenPayload,
        db: AsyncSession,
    ) -> AuthTokensResponse:
        """Rotates refresh tokens and issues fresh access token. Enforces replay detection."""
        # 1. Decode refresh token (validates JWT signature and expiration)
        claims = decode_token(payload.refresh_token, expected_type="refresh")
        user_id = uuid.UUID(claims["sub"])
        session_id = uuid.UUID(claims["session_id"])

        presented_token_hash = hash_token(payload.refresh_token)
        presented_device_hash = hash_token(payload.device_fingerprint)

        # 2. Look up the device session
        stmt = select(DeviceSession).where(DeviceSession.id == session_id)
        result = await db_execute(db, stmt)
        session = result.scalar_one_or_none()

        # Replay Attack / Reuse Detection
        if not session or session.is_revoked or session.refresh_token_hash != presented_token_hash:
            # If an already revoked token is used, trigger emergency session invalidation for user!
            revoke_all_stmt = select(DeviceSession).where(
                DeviceSession.user_id == user_id, DeviceSession.is_revoked.is_(False)
            )
            all_sessions = (await db_execute(db, revoke_all_stmt)).scalars().all()
            for s in all_sessions:
                s.is_revoked = True
            await db_commit(db)

            raise UnauthorizedException(
                "Refresh token reuse or invalid session detected. All sessions have been revoked for your security.",
                code=AppErrorCode.TOKEN_REPLAY_DETECTED,
            )

        # 3. Check expiration
        now = datetime.now(UTC)
        expires_at = (
            session.expires_at
            if session.expires_at.tzinfo
            else session.expires_at.replace(tzinfo=UTC)
        )
        if expires_at < now:
            session.is_revoked = True
            await db_commit(db)
            raise UnauthorizedException(
                "Session has expired. Please log in again.",
                code=AppErrorCode.SESSION_REVOKED,
            )

        # 4. Check device fingerprint consistency
        if session.device_fingerprint_hash != presented_device_hash:
            session.is_revoked = True
            await db_commit(db)
            raise UnauthorizedException(
                "Device fingerprint mismatch. Session revoked.",
                code=AppErrorCode.SESSION_REVOKED,
            )

        # 5. Revoke current session (Rotation step)
        session.is_revoked = True

        # 6. Retrieve user and roles
        user_stmt = (
            select(User)
            .options(selectinload(User.user_roles).selectinload(UserRole.role))
            .where(User.id == user_id)
        )
        user_res = await db_execute(db, user_stmt)
        user = user_res.scalar_one_or_none()

        if not user or not user.is_active:
            await db_commit(db)
            raise ForbiddenException(
                "User account is inactive or not found.", code=AppErrorCode.FORBIDDEN
            )

        user_roles = [ur.role.name for ur in user.user_roles if ur.role]

        # 7. Create new session and rotated tokens
        new_session_id = uuid.uuid4()
        new_refresh_token = create_refresh_token(str(user.id), str(new_session_id))
        new_access_token = create_access_token(str(user.id), user_roles, [], str(new_session_id))

        new_device_session = DeviceSession(
            id=new_session_id,
            user_id=user.id,
            device_fingerprint_hash=presented_device_hash,
            refresh_token_hash=hash_token(new_refresh_token),
            device_platform=session.device_platform,
            app_version=session.app_version,
            is_revoked=False,
            expires_at=now + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS),
        )
        db.add(new_device_session)
        await db_commit(db)

        return AuthTokensResponse(
            access_token=new_access_token,
            refresh_token=new_refresh_token,
            token_type="Bearer",
            expires_in_seconds=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
            user=UserProfileSummary(
                id=str(user.id),
                phone=user.phone,
                preferred_locale=user.preferred_locale,
                is_active=user.is_active,
                is_verified=user.is_verified,
                roles=user_roles,
                permissions=[],
            ),
        )

    @staticmethod
    async def logout(
        session_id: uuid.UUID,
        db: AsyncSession,
    ) -> None:
        """Revokes the current device session."""
        stmt = select(DeviceSession).where(DeviceSession.id == session_id)
        result = await db_execute(db, stmt)
        session = result.scalar_one_or_none()
        if session:
            session.is_revoked = True
            await db_commit(db)

    @staticmethod
    async def get_user_profile(
        user_id: uuid.UUID,
        db: AsyncSession,
    ) -> UserProfileSummary:
        """Returns safe user profile summary."""
        stmt = (
            select(User)
            .options(selectinload(User.user_roles).selectinload(UserRole.role))
            .where(User.id == user_id)
        )
        result = await db_execute(db, stmt)
        user = result.scalar_one_or_none()
        if not user:
            raise NotFoundException("User not found", code=AppErrorCode.NOT_FOUND)

        user_roles = [ur.role.name for ur in user.user_roles if ur.role]

        return UserProfileSummary(
            id=str(user.id),
            phone=user.phone,
            preferred_locale=user.preferred_locale,
            is_active=user.is_active,
            is_verified=user.is_verified,
            roles=user_roles,
            permissions=[],
        )
