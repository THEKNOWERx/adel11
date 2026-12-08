"""Pydantic schemas and enums for MED-RESCUE Emergency Incident Management."""

import uuid
from datetime import datetime
from enum import Enum

from pydantic import BaseModel, ConfigDict, Field, field_validator


class IncidentStatus(str, Enum):
    """The 12 formal states of the MED-RESCUE Incident State Machine."""

    SUBMITTED = "SUBMITTED"
    PENDING_REVIEW = "PENDING_REVIEW"
    UNDER_REVIEW = "UNDER_REVIEW"
    APPROVED = "APPROVED"
    ASSIGNED = "ASSIGNED"
    ACCEPTED = "ACCEPTED"
    EN_ROUTE = "EN_ROUTE"
    ARRIVED = "ARRIVED"
    IN_PROGRESS = "IN_PROGRESS"
    COMPLETED = "COMPLETED"
    REJECTED = "REJECTED"
    CANCELLED = "CANCELLED"


class IncidentCategory(str, Enum):
    """Emergency category taxonomy aligned with emergency protocols."""

    CARDIAC = "CARDIAC"
    TRAUMA = "TRAUMA"
    RESPIRATORY = "RESPIRATORY"
    BURNS = "BURNS"
    CHOKING = "CHOKING"
    ALLERGIC = "ALLERGIC"
    SEIZURE = "SEIZURE"
    STROKE = "STROKE"
    UNCONSCIOUS = "UNCONSCIOUS"
    ROAD_TRAFFIC = "ROAD_TRAFFIC"
    OTHER = "OTHER"


class IncidentSource(str, Enum):
    """Explicit source classification distinguishing citizen submissions from 911 intake."""

    EMERGENCY_PHONE_CALL = "EMERGENCY_PHONE_CALL"
    IN_APP_INCIDENT_RECORD = "IN_APP_INCIDENT_RECORD"
    AUTHORIZED_SERVICE_REQUEST = "AUTHORIZED_SERVICE_REQUEST"
    CONFIRMED_OPERATIONAL_DISPATCH = "CONFIRMED_OPERATIONAL_DISPATCH"


class CreateIncidentRequest(BaseModel):
    """Payload for submitting a new emergency incident."""

    category: IncidentCategory = Field(..., description="Standardized emergency category")
    description: str | None = Field(
        default=None, max_length=1000, description="Optional incident description"
    )
    latitude: float = Field(
        ..., ge=29.18, le=33.40, description="WGS84 latitude within Jordan bounding box"
    )
    longitude: float = Field(
        ..., ge=34.90, le=39.35, description="WGS84 longitude within Jordan bounding box"
    )
    location_accuracy: float = Field(
        default=10.0, ge=1.0, le=500.0, description="Estimated accuracy in meters"
    )
    governorate: str = Field(default="Amman", description="Jordanian governorate")
    source: IncidentSource = Field(
        default=IncidentSource.IN_APP_INCIDENT_RECORD, description="Origin classification"
    )
    idempotency_key: str | None = Field(
        default=None, max_length=64, description="Optional client idempotency key"
    )

    @field_validator("governorate")
    @classmethod
    def validate_gov(cls, v: str) -> str:
        valid_govs = {
            "Amman",
            "Zarqa",
            "Irbid",
            "Aqaba",
            "Mafraq",
            "Jerash",
            "Ajloun",
            "Balqa",
            "Madaba",
            "Karak",
            "Tafilah",
            "Maan",
        }
        if v not in valid_govs:
            # Match case-insensitively if needed
            for g in valid_govs:
                if g.lower() == v.lower():
                    return g
            raise ValueError(f"Governorate must be one of {valid_govs}")
        return v


class ReviewIncidentRequest(BaseModel):
    """Dispatcher review sign-off payload."""

    action: str = Field(..., description="'START_REVIEW', 'APPROVE', or 'REJECT'")
    notes: str | None = Field(
        default=None, max_length=500, description="Review justification or triage notes"
    )
    severity_level: str | None = Field(
        default=None, description="Triage priority level (ESI_1 through ESI_5)"
    )

    @field_validator("action")
    @classmethod
    def validate_action(cls, v: str) -> str:
        upper = v.upper().strip()
        if upper not in {"START_REVIEW", "APPROVE", "REJECT"}:
            raise ValueError("Action must be 'START_REVIEW', 'APPROVE', or 'REJECT'")
        return upper


class AssignIncidentRequest(BaseModel):
    """Assignment payload with concurrency guard."""

    assigned_organization_id: uuid.UUID | None = Field(
        default=None, description="Response agency/hospital organization ID"
    )
    assigned_responder_id: uuid.UUID | None = Field(
        default=None, description="Dispatched responder profile ID"
    )
    expected_version: int | None = Field(
        default=None, ge=1, description="Expected incident version for optimistic locking"
    )
    notes: str | None = Field(
        default=None, max_length=500, description="Operational assignment instructions"
    )


class UpdateIncidentStatusRequest(BaseModel):
    """Operational status transition payload."""

    to_status: IncidentStatus = Field(..., description="Target status in incident lifecycle")
    notes: str | None = Field(
        default=None, max_length=500, description="Operational notes or reason for status change"
    )
    expected_version: int | None = Field(
        default=None, ge=1, description="Expected incident version for optimistic locking"
    )


class CancelIncidentRequest(BaseModel):
    """Incident cancellation payload."""

    reason: str = Field(
        ..., min_length=5, max_length=255, description="Mandatory audit reason for cancellation"
    )


class IncidentStatusHistoryItem(BaseModel):
    """Immutable audit record of a state transition."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    from_status: str | None
    to_status: str
    changed_by_user_id: uuid.UUID | None
    reason: str | None
    created_at: datetime


class IncidentResponse(BaseModel):
    """Comprehensive incident representation."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    reporter_id: uuid.UUID | None = None
    category: str
    description: str | None = None
    latitude: float
    longitude: float
    location_accuracy: float | None = None
    governorate: str
    status: str
    source: str
    assigned_organization_id: uuid.UUID | None = None
    assigned_responder_id: uuid.UUID | None = None
    destination_facility_id: uuid.UUID | None = None
    cdd_reference_number: str | None = None
    cancellation_reason: str | None = None
    cancelled_by_user_id: uuid.UUID | None = None
    cancelled_at: datetime | None = None
    created_at: datetime
    updated_at: datetime | None = None
    version: int = 1
    is_simulated: bool = True
    simulation_mode: str = "CONTROLLED_SIMULATION_ENVIRONMENT"
    simulation_banner: str = (
        "MED-RESCUE SIMULATED INCIDENT - DO NOT DISPATCH REAL ASSETS - NOT A 911 EMERGENCY"
    )
    status_history: list[IncidentStatusHistoryItem] = []
