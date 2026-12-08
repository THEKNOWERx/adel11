"""Pydantic schemas for Healthcare Facilities, Spatial Search, and Verification."""

import uuid
from datetime import datetime
from typing import Any

from pydantic import BaseModel, Field, field_validator


class FacilityContactSummary(BaseModel):
    contact_type: str
    phone_number: str
    extension: str | None = None
    is_primary_emergency: bool = False
    is_verified: bool = True


class FacilityServiceSummary(BaseModel):
    service_code: str
    service_name_ar: str
    service_name_en: str
    is_available_24_7: bool = False


class FacilityOperatingHourSummary(BaseModel):
    day_of_week: int  # 0=Sunday (Jordan start of week) to 6=Saturday
    open_time: str | None = None
    close_time: str | None = None
    is_24_hours: bool = False
    is_closed: bool = False


class FacilityVerificationSummary(BaseModel):
    verification_source: str
    is_verified: bool
    last_verified_at: datetime | None = None
    valid_until: datetime | None = None
    freshness_status: str = Field(
        default="FRESH",
        description="Freshness evaluation: FRESH (verified <= 90d), REVIEW_REQUIRED (> 90d), or STALE (> 180d)",
    )


class HealthcareFacilitySummary(BaseModel):
    """Summarized facility payload for list and map views."""

    id: uuid.UUID
    name_ar: str
    name_en: str
    facility_type: str
    governorate: str
    district: str | None = None
    address_description_ar: str
    address_description_en: str | None = None
    latitude: float
    longitude: float
    operating_status: str
    has_emergency_room: bool
    has_trauma_center: bool
    is_24_7: bool
    is_verified: bool
    primary_phone: str | None = None
    emergency_phone: str | None = None
    data_source: str = "Jordan Ministry of Health & Royal Medical Services Baseline"
    last_verified_at: datetime | None = None
    freshness_status: str = "FRESH"
    distance_km: float | None = None


class HealthcareFacilityDetail(HealthcareFacilitySummary):
    """Detailed facility payload including services, hours, contacts, and audits."""

    contacts: list[FacilityContactSummary] = []
    services: list[FacilityServiceSummary] = []
    operating_hours: list[FacilityOperatingHourSummary] = []
    verification: FacilityVerificationSummary | None = None


class FacilityCategorySummary(BaseModel):
    code: str
    name_ar: str
    name_en: str
    description_ar: str
    description_en: str
    icon_name: str
    count: int = 0


class FacilityCorrectionPayload(BaseModel):
    """Authorized corrections submitted for facility metadata."""

    facility_id: uuid.UUID
    phone_number: str | None = None
    is_24_7: bool | None = None
    operating_status: str | None = None
    correction_notes: str
    reporter_contact: str

    @field_validator("operating_status")
    @classmethod
    def validate_operating_status(cls, v: str | None) -> str | None:
        if v and v not in {
            "NORMAL",
            "HIGH_DEMAND",
            "CRITICAL_DIVERT",
            "CLOSED_TEMPORARY",
            "UNVERIFIED",
        }:
            raise ValueError(f"Invalid operating status: '{v}'")
        return v


class FacilityImportRequest(BaseModel):
    """Payload to initiate controlled dataset ingestion."""

    source_name: str = Field(
        ...,
        min_length=3,
        max_length=200,
        description="Name of the official dataset provider or agency",
    )
    source_license: str = Field(
        ...,
        min_length=3,
        max_length=200,
        description="Public license terms (e.g. Open Data Jordan, CC-BY-4.0)",
    )
    file_format: str = Field(
        default="CSV",
        description="File format: 'CSV' or 'GEOJSON'",
    )
    content: str = Field(
        ...,
        min_length=10,
        max_length=10_000_000,
        description="Raw CSV content or stringified GeoJSON FeatureCollection (max 10MB)",
    )

    @field_validator("file_format")
    @classmethod
    def validate_file_format(cls, v: str) -> str:
        upper = v.upper()
        if upper not in {"CSV", "GEOJSON"}:
            raise ValueError("file_format must be either 'CSV' or 'GEOJSON'")
        return upper


class FacilityImportBatchResponse(BaseModel):
    """Summarized import batch execution status and review progress."""

    id: uuid.UUID
    source_name: str
    source_license: str
    file_format: str
    total_records: int
    valid_records: int
    duplicate_records: int
    invalid_records: int
    status: str
    imported_by_user_id: uuid.UUID | None = None
    created_at: datetime

    class Config:
        from_attributes = True


class FacilityStagingRecordResponse(BaseModel):
    """Staged facility record awaiting clinical or administrative review."""

    id: uuid.UUID
    batch_id: uuid.UUID
    name_ar: str
    name_en: str
    facility_type: str
    governorate: str
    district: str | None = None
    address_ar: str
    address_en: str | None = None
    latitude: float
    longitude: float
    phone: str | None = None
    emergency_phone: str | None = None
    is_24_7: bool
    has_emergency_room: bool
    has_trauma_center: bool
    is_verified: bool
    review_status: str
    duplicate_of_id: uuid.UUID | None = None
    validation_errors: dict[str, Any] | None = None
    review_notes: str | None = None
    reviewed_by_user_id: uuid.UUID | None = None
    reviewed_at: datetime | None = None
    promoted_facility_id: uuid.UUID | None = None
    created_at: datetime

    class Config:
        from_attributes = True


class ApproveStagingRecordRequest(BaseModel):
    """Clinical reviewer approval payload promoting staging record to live facility."""

    notes: str | None = Field(
        default=None,
        max_length=500,
        description="Reviewer verification notes or accreditation reference",
    )


class RejectStagingRecordRequest(BaseModel):
    """Rejection payload documenting reason for refusal."""

    reason: str = Field(
        ...,
        min_length=3,
        max_length=500,
        description="Documented rationale for dataset rejection",
    )
