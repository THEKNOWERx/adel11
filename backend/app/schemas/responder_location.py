"""Pydantic schemas for secure responder duty sessions and location telemetry."""

import uuid
from datetime import datetime
from enum import Enum

from pydantic import BaseModel, ConfigDict, Field


class DutySessionStatus(str, Enum):
    ACTIVE = "ACTIVE"
    ENDED = "ENDED"
    EXPIRED = "EXPIRED"
    REVOKED = "REVOKED"


class LocationFreshness(str, Enum):
    LIVE = "LIVE"
    STALE = "STALE"
    OFFLINE = "OFFLINE"


class StartDutySessionRequest(BaseModel):
    """Payload to authorize and begin a field response duty shift."""

    organization_id: uuid.UUID = Field(..., description="Healthcare organization tenant id")
    consent_granted: bool = Field(
        True, description="Explicit consent for location tracking during duty"
    )
    shift_duration_hours: int = Field(
        default=8, ge=1, le=12, description="Scheduled shift duration (1-12 hours)"
    )
    operating_radius_meters: int = Field(
        default=5000, ge=500, le=25000, description="Response dispatch radius (500m-25km)"
    )


class EndDutySessionRequest(BaseModel):
    """Payload to conclude or terminate a duty shift."""

    duty_session_id: uuid.UUID | None = Field(
        default=None, description="Optional target duty session ID"
    )
    termination_reason: str = Field(
        default="SHIFT_COMPLETED", description="Reason for shift conclusion"
    )


class DutySessionResponse(BaseModel):
    """Duty session metadata response envelope."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    responder_profile_id: uuid.UUID
    organization_id: uuid.UUID
    started_at: datetime
    scheduled_end_at: datetime
    ended_at: datetime | None = None
    status: DutySessionStatus
    consent_granted: bool
    operating_radius_meters: int
    last_location_at: datetime | None = None
    is_active: bool


class SubmitLocationRequest(BaseModel):
    """Payload for submitting GPS telemetry during active duty runs."""

    latitude: float = Field(
        ..., ge=29.18, le=33.38, description="Latitude inside Hashemite Kingdom of Jordan"
    )
    longitude: float = Field(
        ..., ge=34.95, le=39.30, description="Longitude inside Hashemite Kingdom of Jordan"
    )
    accuracy_meters: float = Field(
        ..., ge=0.0, le=100.0, description="GPS horizontal accuracy (max 100m for life safety)"
    )
    speed_kmh: float | None = Field(
        default=None, ge=0.0, le=250.0, description="Ground transit speed in km/h"
    )
    bearing_degrees: float | None = Field(
        default=None, ge=0.0, le=360.0, description="Compass bearing degrees"
    )
    recorded_at: datetime = Field(
        ..., description="Client device hardware capture timestamp (ISO-8601 UTC)"
    )
    incident_id: uuid.UUID | None = Field(
        default=None, description="Active emergency incident assignment if dispatched"
    )
    duty_session_id: uuid.UUID | None = Field(default=None, description="Active duty session ID")


class ResponderLocationResponse(BaseModel):
    """Telemetry item with truthful freshness and last-known location indicators."""

    model_config = ConfigDict(from_attributes=True)

    responder_profile_id: uuid.UUID
    organization_id: uuid.UUID | None = None
    latitude: float
    longitude: float
    accuracy_meters: float | None = None
    speed_kmh: float | None = None
    bearing_degrees: float | None = None
    recorded_at: datetime
    age_seconds: float
    is_live: bool
    freshness_status: LocationFreshness
    incident_id: uuid.UUID | None = None
    duty_session_id: uuid.UUID | None = None


class PurgeTelemetryResponse(BaseModel):
    """Result of statutory PDPL location retention purge."""

    purged_records_count: int
    retention_hours: int
    timestamp: datetime
