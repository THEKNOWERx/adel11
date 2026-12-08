"""Schemas for on-demand medical transport (ride-hailing style ambulance requests)."""

import uuid
from datetime import datetime
from enum import Enum

from pydantic import BaseModel, Field, model_validator

from app.schemas.incidents import IncidentCategory

# Jordan WGS84 bounding box (shared with incident submission validation)
JORDAN_LAT_MIN, JORDAN_LAT_MAX = 29.18, 33.40
JORDAN_LNG_MIN, JORDAN_LNG_MAX = 34.90, 39.35


class ServiceType(str, Enum):
    """Bookable medical transport services."""

    EMERGENCY_AMBULANCE = "EMERGENCY_AMBULANCE"
    PATIENT_TRANSPORT = "PATIENT_TRANSPORT"


class OfferStatus(str, Enum):
    OFFERED = "OFFERED"
    ACCEPTED = "ACCEPTED"
    DECLINED = "DECLINED"
    TIMED_OUT = "TIMED_OUT"
    CANCELLED = "CANCELLED"


class GeoPoint(BaseModel):
    latitude: float = Field(..., ge=JORDAN_LAT_MIN, le=JORDAN_LAT_MAX)
    longitude: float = Field(..., ge=JORDAN_LNG_MIN, le=JORDAN_LNG_MAX)
    label: str | None = Field(default=None, max_length=255)


class FareEstimateRequest(BaseModel):
    service_type: ServiceType
    pickup: GeoPoint
    dropoff: GeoPoint | None = None

    @model_validator(mode="after")
    def require_dropoff_for_transport(self) -> "FareEstimateRequest":
        if self.service_type == ServiceType.PATIENT_TRANSPORT and self.dropoff is None:
            raise ValueError("A drop-off location is required for patient transport.")
        return self


class FareEstimateResponse(BaseModel):
    service_type: ServiceType
    currency: str = "JOD"
    trip_distance_km: float
    estimated_fare_jod: float
    fare_breakdown: dict[str, float]
    available_units: int
    nearest_unit_eta_minutes: int | None
    payment_method: str = "CASH"
    disclaimer_ar: str = "السعر تقديري ويُدفع نقداً عند انتهاء الخدمة."
    disclaimer_en: str = "Estimated price, paid in cash when the service ends."


class CreateRideRequest(FareEstimateRequest):
    category: IncidentCategory = IncidentCategory.OTHER
    notes: str | None = Field(default=None, max_length=1000)
    governorate: str = Field(default="Amman")
    scheduled_for: datetime | None = Field(
        default=None, description="Only for PATIENT_TRANSPORT; omitted means as soon as possible."
    )
    idempotency_key: str | None = Field(default=None, max_length=64)

    @model_validator(mode="after")
    def emergency_cannot_be_scheduled(self) -> "CreateRideRequest":
        if self.service_type == ServiceType.EMERGENCY_AMBULANCE and self.scheduled_for:
            raise ValueError("Emergency ambulance requests cannot be scheduled.")
        return self


class RateRideRequest(BaseModel):
    rating: int = Field(..., ge=1, le=5)
    comment: str | None = Field(default=None, max_length=500)


class AssignedUnit(BaseModel):
    responder_profile_id: uuid.UUID
    display_name: str
    profession: str
    vehicle_type: str | None = None
    vehicle_plate: str | None = None
    organization_name_ar: str | None = None
    organization_name_en: str | None = None
    latitude: float | None = None
    longitude: float | None = None
    location_updated_at: datetime | None = None


class RideTrackingResponse(BaseModel):
    incident_id: uuid.UUID
    status: str
    phase: str = Field(
        ..., description="SEARCHING | MATCHED | ARRIVING | ON_TRIP | COMPLETED | ..."
    )
    service_type: ServiceType
    pickup: GeoPoint
    dropoff: GeoPoint | None = None
    scheduled_for: datetime | None = None
    trip_distance_km: float | None = None
    estimated_fare_jod: float | None = None
    final_fare_jod: float | None = None
    payment_method: str = "CASH"
    eta_minutes: int | None = None
    unit: AssignedUnit | None = None
    citizen_rating: int | None = None
    created_at: datetime
    version: int
    is_simulated: bool = True


class DispatchOfferResponse(BaseModel):
    offer_id: uuid.UUID
    incident_id: uuid.UUID
    service_type: ServiceType
    category: str
    pickup: GeoPoint
    dropoff: GeoPoint | None = None
    distance_to_pickup_km: float
    trip_distance_km: float | None = None
    estimated_fare_jod: float | None = None
    offered_at: datetime
    expires_at: datetime
    notes: str | None = None
