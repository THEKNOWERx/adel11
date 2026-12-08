"""Standardized application error definitions and exception handlers."""

from enum import Enum
from typing import Any

from fastapi import FastAPI, HTTPException, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse


class AppErrorCode(str, Enum):
    """Machine-readable application error codes."""

    UNAUTHORIZED = "UNAUTHORIZED"
    FORBIDDEN = "FORBIDDEN"
    NOT_FOUND = "NOT_FOUND"
    VALIDATION_ERROR = "VALIDATION_ERROR"
    RATE_LIMITED = "RATE_LIMITED"
    CONFLICT = "CONFLICT"
    INVALID_CREDENTIALS = "INVALID_CREDENTIALS"
    EXPIRED_OTP = "EXPIRED_OTP"
    MAX_ATTEMPTS_EXCEEDED = "MAX_ATTEMPTS_EXCEEDED"
    INVALID_OTP = "INVALID_OTP"
    TOKEN_EXPIRED = "TOKEN_EXPIRED"
    TOKEN_INVALID = "TOKEN_INVALID"
    TOKEN_REPLAY_DETECTED = "TOKEN_REPLAY_DETECTED"
    SESSION_REVOKED = "SESSION_REVOKED"
    CROSS_TENANT_ACCESS_DENIED = "CROSS_TENANT_ACCESS_DENIED"
    IDOR_ACCESS_DENIED = "IDOR_ACCESS_DENIED"
    IDEMPOTENCY_CONFLICT = "IDEMPOTENCY_CONFLICT"
    INVALID_STATUS_TRANSITION = "INVALID_STATUS_TRANSITION"
    DUTY_SESSION_INACTIVE = "DUTY_SESSION_INACTIVE"
    DUTY_SESSION_EXPIRED = "DUTY_SESSION_EXPIRED"
    UNAUTHORIZED_TRACKING = "UNAUTHORIZED_TRACKING"
    MISSING_CONSENT = "MISSING_CONSENT"
    STALE_COORDINATES = "STALE_COORDINATES"
    FUTURE_TIMESTAMP = "FUTURE_TIMESTAMP"
    DUPLICATE_LOCATION_UPDATE = "DUPLICATE_LOCATION_UPDATE"
    INACCURATE_LOCATION = "INACCURATE_LOCATION"
    OUT_OF_BOUNDS_LOCATION = "OUT_OF_BOUNDS_LOCATION"
    INTERNAL_ERROR = "INTERNAL_ERROR"


class AppException(Exception):
    """Base application exception for controlled domain errors."""

    def __init__(
        self,
        status_code: int,
        code: AppErrorCode | str,
        message: str,
        details: dict[str, Any] | None = None,
    ) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.code = code.value if isinstance(code, AppErrorCode) else code
        self.message = message
        self.details = details or {}


class UnauthorizedException(AppException):
    def __init__(
        self,
        message: str = "Authentication required",
        code: AppErrorCode | str = AppErrorCode.UNAUTHORIZED,
        details: dict[str, Any] | None = None,
    ) -> None:
        super().__init__(status.HTTP_401_UNAUTHORIZED, code, message, details)


class ForbiddenException(AppException):
    def __init__(
        self,
        message: str = "Access forbidden",
        code: AppErrorCode | str = AppErrorCode.FORBIDDEN,
        details: dict[str, Any] | None = None,
    ) -> None:
        super().__init__(status.HTTP_403_FORBIDDEN, code, message, details)


class NotFoundException(AppException):
    def __init__(
        self,
        message: str = "Resource not found",
        code: AppErrorCode | str = AppErrorCode.NOT_FOUND,
        details: dict[str, Any] | None = None,
    ) -> None:
        super().__init__(status.HTTP_404_NOT_FOUND, code, message, details)


class ConflictException(AppException):
    def __init__(
        self,
        message: str = "Resource conflict",
        code: AppErrorCode | str = AppErrorCode.CONFLICT,
        details: dict[str, Any] | None = None,
    ) -> None:
        super().__init__(status.HTTP_409_CONFLICT, code, message, details)


class RateLimitException(AppException):
    def __init__(
        self,
        message: str = "Too many requests. Please try again later.",
        code: AppErrorCode | str = AppErrorCode.RATE_LIMITED,
        details: dict[str, Any] | None = None,
    ) -> None:
        super().__init__(status.HTTP_429_TOO_MANY_REQUESTS, code, message, details)


class ValidationException(AppException):
    def __init__(
        self,
        message: str = "Validation failed",
        code: AppErrorCode | str = AppErrorCode.VALIDATION_ERROR,
        details: dict[str, Any] | None = None,
    ) -> None:
        super().__init__(status.HTTP_422_UNPROCESSABLE_ENTITY, code, message, details)


class BadRequestException(AppException):
    def __init__(
        self,
        message: str = "Bad request",
        code: AppErrorCode | str = AppErrorCode.VALIDATION_ERROR,
        details: dict[str, Any] | None = None,
    ) -> None:
        super().__init__(status.HTTP_400_BAD_REQUEST, code, message, details)


def register_exception_handlers(app: FastAPI) -> None:
    """Registers standardized error response envelopes on the FastAPI application."""

    @app.exception_handler(AppException)
    async def app_exception_handler(request: Request, exc: AppException) -> JSONResponse:
        correlation_id = getattr(request.state, "correlation_id", "unknown")
        return JSONResponse(
            status_code=exc.status_code,
            content={
                "success": False,
                "data": None,
                "error": {
                    "code": exc.code,
                    "message": exc.message,
                    "details": exc.details,
                },
                "timestamp": getattr(request.state, "start_time_iso", ""),
                "correlationId": correlation_id,
            },
        )

    @app.exception_handler(RequestValidationError)
    async def validation_exception_handler(
        request: Request, exc: RequestValidationError
    ) -> JSONResponse:
        correlation_id = getattr(request.state, "correlation_id", "unknown")
        # Sanitize details to avoid reflecting raw input that might contain credentials
        clean_errors = []
        for err in exc.errors():
            loc = [str(x) for x in err.get("loc", []) if x not in ("password", "token", "otp")]
            clean_errors.append(
                {
                    "field": ".".join(loc),
                    "message": err.get("msg", "Invalid value"),
                    "type": err.get("type", "value_error"),
                }
            )
        return JSONResponse(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            content={
                "success": False,
                "data": None,
                "error": {
                    "code": AppErrorCode.VALIDATION_ERROR.value,
                    "message": "Input validation failed",
                    "details": {"validation_errors": clean_errors},
                },
                "timestamp": getattr(request.state, "start_time_iso", ""),
                "correlationId": correlation_id,
            },
        )

    @app.exception_handler(HTTPException)
    async def http_exception_handler(request: Request, exc: HTTPException) -> JSONResponse:
        correlation_id = getattr(request.state, "correlation_id", "unknown")
        code = (
            AppErrorCode.UNAUTHORIZED.value
            if exc.status_code == 401
            else (
                AppErrorCode.FORBIDDEN.value
                if exc.status_code == 403
                else (
                    AppErrorCode.NOT_FOUND.value
                    if exc.status_code == 404
                    else AppErrorCode.INTERNAL_ERROR.value
                )
            )
        )
        return JSONResponse(
            status_code=exc.status_code,
            content={
                "success": False,
                "data": None,
                "error": {
                    "code": code,
                    "message": str(exc.detail),
                    "details": {},
                },
                "timestamp": getattr(request.state, "start_time_iso", ""),
                "correlationId": correlation_id,
            },
        )

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
        correlation_id = getattr(request.state, "correlation_id", "unknown")
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={
                "success": False,
                "data": None,
                "error": {
                    "code": AppErrorCode.INTERNAL_ERROR.value,
                    "message": "An unexpected internal server error occurred",
                    "details": {},
                },
                "timestamp": getattr(request.state, "start_time_iso", ""),
                "correlationId": correlation_id,
            },
        )
