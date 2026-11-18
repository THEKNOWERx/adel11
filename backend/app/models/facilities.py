"""Healthcare Facilities and Community Pharmacy SQLAlchemy models."""

from datetime import datetime, time, timezone
import uuid
from typing import Any
from sqlalchemy import Boolean, CheckConstraint, DateTime, ForeignKey, Index, Integer, Numeric, String, Text, Time
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.models.base import Base, PostGISGeometry, TimestampMixin, UUIDPrimaryKeyMixin


class HealthcareFacility(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Accredited medical facility or 24/7 on-call community pharmacy in Jordan."""

    __tablename__ = "healthcare_facilities"

    organization_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("organizations.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    name_ar: Mapped[str] = mapped_column(String(200), nullable=False)
    name_en: Mapped[str] = mapped_column(String(200), nullable=False)
    facility_type: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    governorate: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    district: Mapped[str | None] = mapped_column(String(100), nullable=True)
    address_description_ar: Mapped[str] = mapped_column(Text, nullable=False)
    address_description_en: Mapped[str | None] = mapped_column(Text, nullable=True)

    # Coordinates
    latitude: Mapped[float] = mapped_column(Numeric(10, 7), nullable=False)
    longitude: Mapped[float] = mapped_column(Numeric(10, 7), nullable=False)
    geom: Mapped[Any] = mapped_column(PostGISGeometry("POINT", 4326), nullable=False)

    # Operational Status
    operating_status: Mapped[str] = mapped_column(String(30), default="NORMAL", nullable=False, index=True)
    has_emergency_room: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, index=True)
    has_trauma_center: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    is_24_7: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, index=True)
    is_verified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    # Relationships
    organization: Mapped["Organization | None"] = relationship("Organization", back_populates="facilities")
    services: Mapped[list["FacilityService"]] = relationship(back_populates="facility", cascade="all, delete-orphan")
    operating_hours: Mapped[list["FacilityOperatingHour"]] = relationship(back_populates="facility", cascade="all, delete-orphan")
    contacts: Mapped[list["FacilityContact"]] = relationship(back_populates="facility", cascade="all, delete-orphan")
    verification_records: Mapped[list["FacilityVerificationRecord"]] = relationship(back_populates="facility", cascade="all, delete-orphan")

    __table_args__ = (
        Index("ix_facility_geom_gist", "geom", postgresql_using="gist"),
        CheckConstraint(
            "latitude >= 29.18 AND latitude <= 33.38 AND longitude >= 34.95 AND longitude <= 39.30",
            name="check_facility_jordan_coordinates",
        ),
        CheckConstraint(
            "governorate IN ('Amman', 'Zarqa', 'Irbid', 'Aqaba', 'Mafraq', 'Jerash', 'Ajloun', 'Balqa', 'Madaba', 'Karak', 'Tafilah', 'Maan')",
            name="check_facility_governorate",
        ),
        CheckConstraint(
            "facility_type IN ('EMERGENCY_HOSPITAL', 'PUBLIC_HOSPITAL', 'PRIVATE_HOSPITAL', 'COMPREHENSIVE_CENTER', 'PRIMARY_CENTER', 'PHARMACY_24_7', 'POISON_CENTER')",
            name="check_facility_type",
        ),
        CheckConstraint(
            "operating_status IN ('NORMAL', 'HIGH_DEMAND', 'CRITICAL_DIVERT', 'CLOSED_TEMPORARY', 'UNVERIFIED')",
            name="check_facility_operating_status",
        ),
    )


class FacilityService(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Specific clinical services provided at a healthcare facility."""

    __tablename__ = "facility_services"

    facility_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("healthcare_facilities.id", ondelete="CASCADE"),
        nullable=False,
    )
    service_code: Mapped[str] = mapped_column(String(50), nullable=False)
    service_name_ar: Mapped[str] = mapped_column(String(100), nullable=False)
    service_name_en: Mapped[str] = mapped_column(String(100), nullable=False)
    is_available_24_7: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    facility: Mapped["HealthcareFacility"] = relationship(back_populates="services")

    __table_args__ = (
        Index("uq_facility_service", "facility_id", "service_code", unique=True),
        CheckConstraint(
            "service_code IN ('ADULT_ICU', 'PEDIATRIC_ICU', 'EMERGENCY_TRIAGE', 'BURNS_UNIT', 'CATH_LAB', 'ANTIVENOM_SERUM', 'DIALYSIS', 'BLOOD_BANK', 'OXYGEN_SUPPLY')",
            name="check_facility_service_code",
        ),
    )


class FacilityOperatingHour(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Weekly schedule and rotating shift hours."""

    __tablename__ = "facility_operating_hours"

    facility_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("healthcare_facilities.id", ondelete="CASCADE"),
        nullable=False,
    )
    day_of_week: Mapped[int] = mapped_column(Integer, nullable=False)  # 0=Sunday (Jordan workweek start) to 6=Saturday
    open_time: Mapped[time | None] = mapped_column(Time, nullable=True)
    close_time: Mapped[time | None] = mapped_column(Time, nullable=True)
    is_24_hours: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    is_closed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    facility: Mapped["HealthcareFacility"] = relationship(back_populates="operating_hours")

    __table_args__ = (
        Index("uq_facility_day", "facility_id", "day_of_week", unique=True),
        CheckConstraint("day_of_week >= 0 AND day_of_week <= 6", name="check_day_of_week_range"),
    )


class FacilityContact(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Direct phone hotlines, emergency bay phone lines, and reception numbers."""

    __tablename__ = "facility_contacts"

    facility_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("healthcare_facilities.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    contact_type: Mapped[str] = mapped_column(String(30), nullable=False)
    phone_number: Mapped[str] = mapped_column(String(20), nullable=False)
    extension: Mapped[str | None] = mapped_column(String(10), nullable=True)
    is_primary_emergency: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    is_verified: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    facility: Mapped["HealthcareFacility"] = relationship(back_populates="contacts")

    __table_args__ = (
        CheckConstraint(
            "contact_type IN ('EMERGENCY_DESK', 'AMBULANCE_INTAKE', 'POISON_HOTLINE', 'RECEPTION', 'PHARMACY_NIGHT_LINE')",
            name="check_contact_type",
        ),
    )


class FacilityVerificationRecord(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Official audit verification record for healthcare facilities."""

    __tablename__ = "facility_verification_records"

    facility_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("healthcare_facilities.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    verified_by_user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    verification_source: Mapped[str] = mapped_column(String(100), nullable=False)  # e.g. "Ministry of Health Official List", "Direct Phone Call"
    verification_notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    valid_until: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)

    facility: Mapped["HealthcareFacility"] = relationship(back_populates="verification_records")
