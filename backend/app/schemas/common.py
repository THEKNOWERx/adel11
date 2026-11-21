"""Common API schemas and standardized response envelopes."""

from datetime import UTC, datetime
from typing import Any, Generic, TypeVar

from pydantic import BaseModel, Field

T = TypeVar("T")


class ApiErrorDetail(BaseModel):
    """Standardized error payload."""

    code: str
    message: str
    details: dict[str, Any] | None = None


class ApiResponseEnvelope(BaseModel, Generic[T]):
    """Standard API response envelope conforming to @med-rescue/shared-types."""

    success: bool
    data: T | None = None
    error: ApiErrorDetail | None = None
    timestamp: str = Field(default_factory=lambda: datetime.now(UTC).isoformat())
    correlationId: str = Field(default="")
    meta: dict[str, Any] | None = None


def create_success_response(
    data: Any = None,
    correlation_id: str = "",
) -> dict[str, Any]:
    """Helper to generate standard success response dictionary."""
    return {
        "success": True,
        "data": data,
        "error": None,
        "timestamp": datetime.now(UTC).isoformat(),
        "correlationId": correlation_id,
    }


def create_error_response(
    code: str,
    message: str,
    details: dict[str, Any] | None = None,
    correlation_id: str = "",
) -> dict[str, Any]:
    """Helper to generate standard error response dictionary."""
    return {
        "success": False,
        "data": None,
        "error": {
            "code": code,
            "message": message,
            "details": details or {},
        },
        "timestamp": datetime.now(UTC).isoformat(),
        "correlationId": correlation_id,
    }
