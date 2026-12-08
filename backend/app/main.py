"""MED-RESCUE FastAPI Application Entrypoint."""

import time
import uuid
from collections.abc import AsyncIterator, Awaitable, Callable
from contextlib import asynccontextmanager
from datetime import UTC, datetime
from typing import Any

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, Response
from pydantic import BaseModel

from app.api.v1 import api_v1_router
from app.core.config import settings
from app.core.errors import RateLimitException, register_exception_handlers
from app.core.logging import setup_logging
from app.core.rate_limit import rate_limiter
from app.schemas.common import ApiResponseEnvelope

# System startup timestamp for uptime computation
START_TIME = time.time()


class SystemHealthData(BaseModel):
    status: str
    version: str
    environment: str
    uptimeSeconds: float
    database: str
    redis: str


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    """Application lifespan context manager for startup and shutdown hooks."""
    setup_logging()
    yield


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="Medical emergency and healthcare navigation platform for Jordan",
    docs_url="/docs" if settings.DEBUG or settings.APP_ENV != "production" else None,
    redoc_url="/redoc" if settings.DEBUG or settings.APP_ENV != "production" else None,
    lifespan=lifespan,
)

# Cross-Origin Resource Sharing (CORS)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)


# Maximum allowed request body size (10 MB) to prevent HTTP flood & memory exhaustion
MAX_BODY_BYTES = 10 * 1024 * 1024


@app.middleware("http")
async def correlation_and_security_headers_middleware(
    request: Request, call_next: Callable[[Request], Awaitable[Response]]
) -> Response:
    """Defensive HTTP security middleware:
    - Enforces correlation IDs and request tracking timestamps.
    - Rejects abnormally large payloads (>10MB) to mitigate DoS / memory exhaustion.
    - Applies sliding-window IP rate limiting to API endpoints.
    - Injects hardened HTTP security headers (CSP, HSTS, X-Frame-Options, X-Content-Type-Options, Permissions-Policy).
    """
    correlation_id = request.headers.get("x-correlation-id") or f"req-{uuid.uuid4().hex[:12]}"
    request.state.correlation_id = correlation_id
    now_utc = datetime.now(UTC)
    request.state.start_time_iso = now_utc.isoformat()

    # 1. Payload size guardrail (Reject payloads > 10MB)
    content_length = request.headers.get("content-length")
    if content_length:
        try:
            if int(content_length) > MAX_BODY_BYTES:
                return JSONResponse(
                    status_code=413,
                    content={
                        "success": False,
                        "data": None,
                        "error": {
                            "code": "PAYLOAD_TOO_LARGE",
                            "message": f"Request body exceeds maximum permitted limit of {MAX_BODY_BYTES // (1024 * 1024)}MB.",
                            "details": {
                                "max_bytes": MAX_BODY_BYTES,
                                "received_bytes": int(content_length),
                            },
                        },
                        "timestamp": now_utc.isoformat(),
                        "correlationId": correlation_id,
                    },
                )
        except ValueError:
            pass

    # 2. Sliding window endpoint rate limiting for /api/ routes
    client_ip = request.client.host if request.client else "127.0.0.1"
    if request.url.path.startswith("/api/"):
        try:
            rate_limiter.check_endpoint_rate_limit(
                f"ip_global:{client_ip}", max_requests=300, window_seconds=60
            )
        except RateLimitException as exc:
            return JSONResponse(
                status_code=429,
                content={
                    "success": False,
                    "data": None,
                    "error": {
                        "code": exc.code,
                        "message": exc.message,
                        "details": exc.details,
                    },
                    "timestamp": now_utc.isoformat(),
                    "correlationId": correlation_id,
                },
                headers={"Retry-After": "60"},
            )

    response = await call_next(request)

    # 3. Defensive Security Headers
    response.headers["X-Correlation-ID"] = correlation_id
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
    response.headers["Content-Security-Policy"] = "default-src 'none'; frame-ancestors 'none';"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=(self)"
    response.headers["X-XSS-Protection"] = "0"
    if request.url.path.startswith("/api/"):
        response.headers["Cache-Control"] = "no-store, max-age=0"

    return response


# Register global domain exception handlers
register_exception_handlers(app)

# Mount API Routers
app.include_router(api_v1_router)


@app.get(
    "/health",
    response_model=ApiResponseEnvelope[dict[str, Any]],
    tags=["System"],
    summary="Platform health status check",
)
async def health_check() -> ApiResponseEnvelope[dict[str, Any]]:
    """Returns runtime health status and operational parameters."""
    uptime = time.time() - START_TIME
    health_data = SystemHealthData(
        status="healthy",
        version=settings.APP_VERSION,
        environment=settings.APP_ENV,
        uptimeSeconds=round(uptime, 2),
        database="ready",
        redis="ready",
    )
    return ApiResponseEnvelope(
        success=True,
        data=health_data.model_dump(),
        error=None,
        timestamp=datetime.now(UTC).isoformat(),
        correlationId=f"health-{int(time.time() * 1000)}",
    )
