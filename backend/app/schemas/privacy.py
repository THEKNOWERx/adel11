"""Privacy, Consent, and Jordan PDPL Compliance Schemas."""

import uuid
from datetime import datetime
from typing import Any

from pydantic import BaseModel, Field


class ConsentGrantRequest(BaseModel):
    purpose: str = Field(
        ..., description="Consent purpose e.g. EMERGENCY_TELEMETRY, NON_URGENT_HEALTH_PROFILE"
    )
    user_agent: str | None = Field(default=None, max_length=255)


class ConsentWithdrawRequest(BaseModel):
    purpose: str = Field(..., description="Consent purpose to revoke")
    reason: str | None = Field(default=None, max_length=500)


class ConsentRecordResponse(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    consent_purpose: str
    is_granted: bool
    granted_at: datetime
    revoked_at: datetime | None = None

    model_config = {"from_attributes": True}


class PrivacyRequestCreate(BaseModel):
    request_type: str = Field(
        ...,
        description="Type of request: DATA_EXPORT, RIGHT_TO_ERASURE, RECTIFICATION, CONSENT_WITHDRAWAL",
    )
    details: dict[str, Any] | None = Field(
        default=None, description="Optional parameters for rectification or notes"
    )


class PrivacyRequestResponse(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    request_type: str
    status: str
    requested_at: datetime
    completed_at: datetime | None = None
    fulfillment_notes: str | None = None

    model_config = {"from_attributes": True}


class DataExportResponse(BaseModel):
    user_id: uuid.UUID
    phone: str
    is_verified: bool
    created_at: datetime
    profile: dict[str, Any] | None = None
    active_consents: list[str] = Field(default_factory=list)
    consent_history: list[dict[str, Any]] = Field(default_factory=list)
    active_device_sessions: int = 0
    exported_at: datetime
    regulatory_notice: str = (
        "Pursuant to Jordan Personal Data Protection Law No. 24 of 2023 Article 7"
    )


class MedicalProfileUpdateRequest(BaseModel):
    first_name: str | None = Field(default=None, min_length=2, max_length=100)
    last_name: str | None = Field(default=None, min_length=2, max_length=100)
    blood_type: str | None = Field(default=None, pattern=r"^(A|B|AB|O)[+-]$")
    emergency_contact_phone: str | None = Field(default=None, max_length=20)
    emergency_contact_name: str | None = Field(default=None, max_length=100)
    allergies: list[str] | None = Field(default=None)


class MedicalProfileResponse(BaseModel):
    user_id: uuid.UUID
    first_name: str
    last_name: str
    blood_type: str | None = None
    emergency_contact_phone: str | None = None
    emergency_contact_name: str | None = None
    known_allergies: list[str] = Field(default_factory=list)
    updated_at: datetime | None = None


class RetentionPurgeRequest(BaseModel):
    table_name: str = Field(
        default="responder_locations", description="Table targeted for retention purge"
    )
    retention_days: int = Field(
        default=1, ge=0, le=365, description="Retention age threshold in days (0 or 1 for 24h)"
    )


class RetentionPurgeResponse(BaseModel):
    table_name: str
    retention_days: int
    records_purged_count: int
    purged_at: datetime
    status: str
