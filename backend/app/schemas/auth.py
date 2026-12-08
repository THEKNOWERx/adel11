"""Authentication and Authorization Pydantic Schemas."""

from typing import Literal

from pydantic import BaseModel, Field, field_validator

from app.core.security import normalize_jordan_phone


class OtpRequestPayload(BaseModel):
    """Payload to request an emergency verification OTP via SMS."""

    phone: str = Field(
        ..., description="Jordanian mobile number (e.g. +962791234567 or 0791234567)"
    )
    channel: Literal["sms", "whatsapp"] = "sms"
    preferred_locale: Literal["ar", "en"] = "ar"

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v: str) -> str:
        return normalize_jordan_phone(v)


class OtpVerifyPayload(BaseModel):
    """Payload to verify an OTP and obtain session tokens."""

    phone: str = Field(..., description="Jordanian mobile number")
    otp: str = Field(..., min_length=6, max_length=6, description="6-digit numeric OTP code")
    device_fingerprint: str = Field(
        ..., min_length=8, description="Unique client device fingerprint"
    )
    device_platform: str = Field(
        default="ANDROID", description="Platform: ANDROID, IOS, or WEB_ADMIN"
    )
    app_version: str = Field(default="0.1.0")

    @field_validator("device_platform")
    @classmethod
    def validate_platform(cls, v: str) -> str:
        clean = v.strip().upper()
        if clean in ("ANDROID", "IOS", "WEB_ADMIN"):
            return clean
        if clean in ("WEB", "SIMULATOR"):
            return "ANDROID"
        raise ValueError("device_platform must be one of: ANDROID, IOS, WEB_ADMIN")

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v: str) -> str:
        return normalize_jordan_phone(v)

    @field_validator("otp")
    @classmethod
    def validate_otp(cls, v: str) -> str:
        if not v.isdigit():
            raise ValueError("OTP code must contain only numeric digits.")
        return v


class RefreshTokenPayload(BaseModel):
    """Payload to exchange a refresh token for rotated tokens."""

    refresh_token: str = Field(..., description="Active cryptographically signed refresh token")
    device_fingerprint: str = Field(..., description="Device fingerprint must match the session")


class LogoutPayload(BaseModel):
    """Payload to revoke active session."""

    refresh_token: str | None = Field(
        default=None, description="Optional specific refresh token to revoke"
    )


class UserProfileSummary(BaseModel):
    """Safe user profile response without password hashes or plaintext tokens."""

    id: str
    phone: str
    preferred_locale: str
    is_active: bool
    is_verified: bool
    roles: list[str]
    permissions: list[str]


class AuthTokensResponse(BaseModel):
    """Authentication success response containing tokens and session metadata."""

    access_token: str
    refresh_token: str
    token_type: str = "Bearer"
    expires_in_seconds: int
    user: UserProfileSummary
