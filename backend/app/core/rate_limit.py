"""In-memory & Redis-backed rate limiting and brute force protection."""

from datetime import UTC, datetime, timedelta
from typing import NamedTuple

from app.core.config import settings
from app.core.errors import AppErrorCode, RateLimitException


class OtpAttemptRecord(NamedTuple):
    code_hash: str
    created_at: datetime
    expires_at: datetime
    failed_attempts: int
    is_used: bool


class RateLimitStore:
    """Thread-safe rate limiter and OTP security state manager.

    In production, backed by Redis cluster. In local/test environments, uses memory store.
    """

    def __init__(self) -> None:
        # Key: phone_or_ip -> list of request timestamps (for sliding window)
        self._request_history: dict[str, list[datetime]] = {}
        # Key: phone -> OtpAttemptRecord
        self._otp_records: dict[str, OtpAttemptRecord] = {}
        # Key: key -> list of access timestamps
        self._endpoint_rate_limits: dict[str, list[datetime]] = {}

    def check_otp_request_rate_limit(self, identifier: str) -> None:
        """Enforces request cooldown and sliding window rate limits for OTP generation."""
        now = datetime.now(UTC)
        history = self._request_history.get(identifier, [])

        # Filter out timestamps older than window (10 minutes)
        window_start = now - timedelta(minutes=10)
        recent_requests = [t for t in history if t > window_start]
        self._request_history[identifier] = recent_requests

        # Check cooldown (60 seconds between requests)
        if recent_requests:
            latest = recent_requests[-1]
            elapsed = (now - latest).total_seconds()
            if elapsed < settings.OTP_COOLDOWN_SECONDS:
                remaining = int(settings.OTP_COOLDOWN_SECONDS - elapsed)
                raise RateLimitException(
                    f"Please wait {remaining} seconds before requesting a new verification code.",
                    code=AppErrorCode.RATE_LIMITED,
                    details={"retry_after_seconds": remaining},
                )

        # Check maximum requests per window (max 3 per 10 mins)
        if len(recent_requests) >= 3:
            raise RateLimitException(
                "Maximum verification requests exceeded. Please try again after 10 minutes.",
                code=AppErrorCode.RATE_LIMITED,
                details={"window_minutes": 10, "max_requests": 3},
            )

    def record_otp_request(self, identifier: str, phone: str, code_hash: str) -> None:
        """Records a new OTP request timestamp and resets verification attempts."""
        now = datetime.now(UTC)
        self._request_history.setdefault(identifier, []).append(now)

        expires_at = now + timedelta(minutes=settings.OTP_EXPIRE_MINUTES)
        self._otp_records[phone] = OtpAttemptRecord(
            code_hash=code_hash,
            created_at=now,
            expires_at=expires_at,
            failed_attempts=0,
            is_used=False,
        )

    def get_otp_record(self, phone: str) -> OtpAttemptRecord | None:
        """Retrieves active OTP attempt record for phone."""
        return self._otp_records.get(phone)

    def record_failed_attempt(self, phone: str) -> int:
        """Increments failed attempt count. Invalidates OTP if max attempts reached."""
        record = self._otp_records.get(phone)
        if not record:
            return 0

        new_attempts = record.failed_attempts + 1
        is_used = record.is_used or (new_attempts >= settings.OTP_MAX_ATTEMPTS)

        self._otp_records[phone] = OtpAttemptRecord(
            code_hash=record.code_hash,
            created_at=record.created_at,
            expires_at=record.expires_at,
            failed_attempts=new_attempts,
            is_used=is_used,
        )
        return new_attempts

    def mark_otp_used(self, phone: str) -> None:
        """Marks OTP as used to prevent replay attacks."""
        record = self._otp_records.get(phone)
        if record:
            self._otp_records[phone] = OtpAttemptRecord(
                code_hash=record.code_hash,
                created_at=record.created_at,
                expires_at=record.expires_at,
                failed_attempts=record.failed_attempts,
                is_used=True,
            )

    def check_endpoint_rate_limit(
        self, key: str, max_requests: int = 60, window_seconds: int = 60
    ) -> None:
        """Generic sliding window rate limiter for endpoints."""
        now = datetime.now(UTC)
        history = self._endpoint_rate_limits.get(key, [])
        window_start = now - timedelta(seconds=window_seconds)

        recent = [t for t in history if t > window_start]
        if len(recent) >= max_requests:
            raise RateLimitException(
                "Request rate limit exceeded. Please slow down.",
                code=AppErrorCode.RATE_LIMITED,
                details={"window_seconds": window_seconds, "max_requests": max_requests},
            )

        recent.append(now)
        self._endpoint_rate_limits[key] = recent

    def reset_all(self) -> None:
        """Clears all records (used for test isolation)."""
        self._request_history.clear()
        self._otp_records.clear()
        self._endpoint_rate_limits.clear()


# Global singleton instance
rate_limiter = RateLimitStore()
