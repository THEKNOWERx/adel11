"""MED-RESCUE FastAPI Application Entrypoint."""

from contextlib import asynccontextmanager
from datetime import datetime, timezone
import time
from typing import Any
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from app.core.config import settings
from app.core.logging import setup_logging

# System startup timestamp for uptime computation
START_TIME = time.time()


class SystemHealthData(BaseModel):
    status: str
    version: str
    environment: str
    uptimeSeconds: float
    database: str
    redis: str


class ApiResponseEnvelope(BaseModel):
    success: bool
    data: Any | None = None
    error: dict[str, Any] | None = None
    timestamp: str
    correlationId: str


@asynccontextmanager
async def lifespan(app: FastAPI):  # noqa: ARG001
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


@app.get(
    "/health",
    response_model=ApiResponseEnvelope,
    tags=["System"],
    summary="Platform health status check",
)
async def health_check() -> ApiResponseEnvelope:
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
        timestamp=datetime.now(timezone.utc).isoformat(),
        correlationId=f"health-{int(time.time() * 1000)}",
    )
