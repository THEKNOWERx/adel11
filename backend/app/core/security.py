"""Cryptographic security utilities, JWT tokens, OTP generation, and hashing."""

import hashlib
import re
import secrets
from datetime import UTC, datetime, timedelta
from typing import Any

import jwt
from passlib.context import CryptContext  # type: ignore[import-untyped]

from app.core.config import settings
from app.core.errors import AppErrorCode, UnauthorizedException

# Password hashing configuration (BCrypt with automatic salt generation)
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# Jordan mobile number pattern: +9627[789]XXXXXXX or 07[789]XXXXXXX
JORDAN_PHONE_REGEX = re.compile(r"^(\+?962|0)?(7[789]\d{7})$")


def normalize_jordan_phone(phone: str) -> str:
    """Validates and normalizes Jordanian mobile numbers to standard E.164 (+9627XXXXXXXX).

    Rejects non-Jordanian numbers or landlines for emergency SMS/OTP security.
    """
    clean_phone = re.sub(r"[\s\-\(\)]", "", phone.strip())
    match = JORDAN_PHONE_REGEX.match(clean_phone)
    if not match:
        raise ValueError(
            f"Invalid Jordanian mobile phone format: '{phone}'. Expected +9627XXXXXXXX or 07XXXXXXXX."
        )
    subscriber_number = match.group(2)  # 7[789]XXXXXXX
    return f"+962{subscriber_number}"


def generate_otp_code(length: int = 6) -> str:
    """Generates a cryptographically secure numeric OTP."""
    digits = "0123456789"
    return "".join(secrets.choice(digits) for _ in range(length))


def hash_token(raw_token: str) -> str:
    """Computes SHA-256 digest of a token/secret for safe storage."""
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def hash_password(password: str) -> str:
    """Hashes a plaintext password using BCrypt."""
    return pwd_context.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verifies a plaintext password against a BCrypt hash."""
    return pwd_context.verify(plain_password, hashed_password)


def mask_national_id(national_id: str) -> str:
    """Masks a national ID showing only the last 4 digits (e.g. '******1234')."""
    clean_id = national_id.strip()
    if len(clean_id) <= 4:
        return "****"
    return f"{'*' * (len(clean_id) - 4)}{clean_id[-4:]}"


def hash_national_id(national_id: str) -> str:
    """Hashes a national ID using SHA-256 for deterministic unique lookup without storing raw ID."""
    return hashlib.sha256(national_id.strip().encode("utf-8")).hexdigest()


def create_access_token(
    user_id: str,
    roles: list[str],
    permissions: list[str],
    session_id: str,
    expires_delta: timedelta | None = None,
) -> str:
    """Creates a signed JWT access token."""
    now = datetime.now(UTC)
    if expires_delta is not None:
        expire = now + expires_delta
    else:
        expire = now + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)

    payload: dict[str, Any] = {
        "sub": str(user_id),
        "roles": roles,
        "permissions": permissions,
        "session_id": str(session_id),
        "type": "access",
        "iat": int(now.timestamp()),
        "exp": int(expire.timestamp()),
        "jti": secrets.token_hex(16),
    }

    return jwt.encode(
        payload,
        settings.JWT_SECRET_KEY,
        algorithm=settings.JWT_ALGORITHM,
    )


def create_refresh_token(
    user_id: str,
    session_id: str,
    expires_delta: timedelta | None = None,
) -> str:
    """Creates a signed JWT refresh token."""
    now = datetime.now(UTC)
    if expires_delta is not None:
        expire = now + expires_delta
    else:
        expire = now + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)

    payload: dict[str, Any] = {
        "sub": str(user_id),
        "session_id": str(session_id),
        "type": "refresh",
        "iat": int(now.timestamp()),
        "exp": int(expire.timestamp()),
        "jti": secrets.token_hex(16),
    }

    return jwt.encode(
        payload,
        settings.JWT_SECRET_KEY,
        algorithm=settings.JWT_ALGORITHM,
    )


def decode_token(token: str, expected_type: str | None = None) -> dict[str, Any]:
    """Decodes, validates signature, and verifies claims of a JWT token.

    Raises UnauthorizedException with specific error code on failure.
    """
    try:
        payload = jwt.decode(
            token,
            settings.JWT_SECRET_KEY,
            algorithms=[settings.JWT_ALGORITHM],
            options={"require": ["sub", "exp", "iat", "type"]},
        )
        if expected_type and payload.get("type") != expected_type:
            raise UnauthorizedException(
                f"Invalid token type. Expected '{expected_type}', got '{payload.get('type')}'.",
                code=AppErrorCode.TOKEN_INVALID,
            )
        return payload
    except jwt.ExpiredSignatureError as e:
        raise UnauthorizedException(
            "Authentication token has expired. Please log in again.",
            code=AppErrorCode.TOKEN_EXPIRED,
        ) from e
    except jwt.InvalidTokenError as e:
        raise UnauthorizedException(
            "Invalid authentication token.",
            code=AppErrorCode.TOKEN_INVALID,
        ) from e
