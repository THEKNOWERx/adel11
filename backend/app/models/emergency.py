"""Emergency Incident Management and Responder Dispatch SQLAlchemy models."""

from datetime import datetime, timezone
import uuid
from typing import Any
from sqlalchemy import Boolean, CheckConstraint, DateTime, ForeignKey, Index, Integer, Numeric, String, Text
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.models.base import Base, PostGISGeometry, TimestampMixin, UUIDPrimaryKeyMixin


class Incident(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Emergency assistance request entity."""

    __tablename__ = "incidents"

    idempotency_key: Mapped[str] = mapped_column(String(64), unique=True, index=True, nullable=False)
    citizen_user_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    status: Mapped[str] = mapped_column(String(30), default="SUBMITTED", nullable=False, index=True)
    category: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    severity_level: Mapped[str] = mapped_column(String(20), default="ESI_2", nullable=False)
    governorate: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    assigned_responder_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("responder_profiles.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    destination_facility_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("healthcare_facilities.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    cdd_reference_number: Mapped[str | None] = mapped_column(String(50), nullable=True)  # CDD 911 dispatch ticket ID
    resolved_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True, index=True)
    cancellation_reason: Mapped[str | None] = mapped_column(String(255), nullable=True)

    # Relationships
    location: Mapped["IncidentLocation | None"] = relationship(back_populates="incident", uselist=False, cascade="all, delete-orphan")
    assignments: Mapped[list["IncidentAssignment"]] = relationship(back_populates="incident", cascade="all, delete-orphan")
    status_history: Mapped[list["IncidentStatusHistory"]] = relationship(back_populates="incident", cascade="all, delete-orphan")
    notes: Mapped[list["IncidentNote"]] = relationship(back_populates="incident", cascade="all, delete-orphan")
    destination_facility: Mapped["HealthcareFacility | None"] = relationship("HealthcareFacility")

    __table_args__ = (
        CheckConstraint(
            "status IN ('SUBMITTED', 'TRIAGED', 'SEARCHING_RESPONDERS', 'RESPONDER_ASSIGNED', 'RESPONDER_EN_ROUTE', 'ON_SCENE', 'HANDOVER_TO_CDD', 'ESCALATED_TO_CDD', 'RESOLVED', 'CANCELLED', 'FALSE_ALARM', 'REJECTED')",
            name="check_incident_status",
        ),
        CheckConstraint(
            "category IN ('CARDIAC_CHEST_PAIN', 'RESPIRATORY_DISTRESS', 'CHOKING_AIRWAY', 'TRAUMA_HEAVY_BLEEDING', 'BURNS', 'POISONING_ENVENOMATION', 'UNCONSCIOUS_FAINTING', 'PEDIATRIC_EMERGENCY', 'OTHER')",
            name="check_incident_category",
        ),
        CheckConstraint(
            "severity_level IN ('ESI_1', 'ESI_2', 'ESI_3', 'ESI_4', 'ESI_5')",
            name="check_incident_severity",
        ),
        CheckConstraint(
            "governorate IN ('Amman', 'Zarqa', 'Irbid', 'Aqaba', 'Mafraq', 'Jerash', 'Ajloun', 'Balqa', 'Madaba', 'Karak', 'Tafilah', 'Maan')",
            name="check_incident_governorate",
        ),
    )


class IncidentLocation(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Geographical coordinate payload of an emergency incident."""

    __tablename__ = "incident_locations"

    incident_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("incidents.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
    )
    latitude: Mapped[float] = mapped_column(Numeric(10, 7), nullable=False)
    longitude: Mapped[float] = mapped_column(Numeric(10, 7), nullable=False)
    geom: Mapped[Any] = mapped_column(PostGISGeometry("POINT", 4326), nullable=False)
    accuracy_meters: Mapped[float | None] = mapped_column(Numeric(6, 2), nullable=True)
    landmark_ar: Mapped[str | None] = mapped_column(String(255), nullable=True)

    incident: Mapped["Incident"] = relationship(back_populates="location")

    __table_args__ = (
        Index("ix_incident_location_geom_gist", "geom", postgresql_using="gist"),
        CheckConstraint(
            "latitude >= 29.18 AND latitude <= 33.38 AND longitude >= 34.95 AND longitude <= 39.30",
            name="check_incident_location_jordan_bounds",
        ),
    )


class IncidentAssignment(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Proximity dispatch dispatch alerts sent to candidate responders."""

    __tablename__ = "incident_assignments"

    incident_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("incidents.id", ondelete="CASCADE"),
        nullable=False,
    )
    responder_profile_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("responder_profiles.id", ondelete="CASCADE"),
        nullable=False,
    )
    assignment_status: Mapped[str] = mapped_column(String(30), default="OFFERED", nullable=False, index=True)
    offered_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    responded_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    distance_meters_at_offer: Mapped[int] = mapped_column(Integer, nullable=False)

    incident: Mapped["Incident"] = relationship(back_populates="assignments")
    responder: Mapped["ResponderProfile"] = relationship("ResponderProfile")

    __table_args__ = (
        Index("uq_incident_responder_assignment", "incident_id", "responder_profile_id", unique=True),
        CheckConstraint(
            "assignment_status IN ('OFFERED', 'ACCEPTED', 'DECLINED', 'TIMED_OUT', 'CANCELLED')",
            name="check_assignment_status",
        ),
    )


class IncidentStatusHistory(Base, UUIDPrimaryKeyMixin):
    """Immutable append-only audit trail of every incident state transition."""

    __tablename__ = "incident_status_history"

    incident_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("incidents.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    from_status: Mapped[str | None] = mapped_column(String(30), nullable=True)
    to_status: Mapped[str] = mapped_column(String(30), nullable=False)
    changed_by_user_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    reason: Mapped[str | None] = mapped_column(String(255), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    incident: Mapped["Incident"] = relationship(back_populates="status_history")

    __table_args__ = (
        CheckConstraint(
            "from_status IS NULL OR from_status IN ('SUBMITTED', 'TRIAGED', 'SEARCHING_RESPONDERS', 'RESPONDER_ASSIGNED', 'RESPONDER_EN_ROUTE', 'ON_SCENE', 'HANDOVER_TO_CDD', 'ESCALATED_TO_CDD', 'RESOLVED', 'CANCELLED', 'FALSE_ALARM', 'REJECTED')",
            name="check_history_from_status",
        ),
        CheckConstraint(
            "to_status IN ('SUBMITTED', 'TRIAGED', 'SEARCHING_RESPONDERS', 'RESPONDER_ASSIGNED', 'RESPONDER_EN_ROUTE', 'ON_SCENE', 'HANDOVER_TO_CDD', 'ESCALATED_TO_CDD', 'RESOLVED', 'CANCELLED', 'FALSE_ALARM', 'REJECTED')",
            name="check_history_to_status",
        ),
    )


class ResponderLocation(Base, UUIDPrimaryKeyMixin):
    """Ephemeral coordinate log of responding units during active transit.

    Subject to automatic 24-hour retention purge policy under Jordan PDPL.
    """

    __tablename__ = "responder_locations"

    responder_profile_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("responder_profiles.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    incident_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("incidents.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    latitude: Mapped[float] = mapped_column(Numeric(10, 7), nullable=False)
    longitude: Mapped[float] = mapped_column(Numeric(10, 7), nullable=False)
    geom: Mapped[Any] = mapped_column(PostGISGeometry("POINT", 4326), nullable=False)
    speed_kmh: Mapped[float | None] = mapped_column(Numeric(5, 2), nullable=True)
    bearing_degrees: Mapped[float | None] = mapped_column(Numeric(5, 2), nullable=True)
    recorded_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
        index=True,
    )

    __table_args__ = (
        Index("ix_responder_location_geom_gist", "geom", postgresql_using="gist"),
        CheckConstraint(
            "latitude >= 29.18 AND latitude <= 33.38 AND longitude >= 34.95 AND longitude <= 39.30",
            name="check_responder_location_jordan_bounds",
        ),
    )


class IncidentNote(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Operational first-aid notes and clinical handover records (Strictly non-diagnostic)."""

    __tablename__ = "incident_notes"

    incident_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("incidents.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    author_user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    note_type: Mapped[str] = mapped_column(String(30), default="OPERATIONAL", nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)

    incident: Mapped["Incident"] = relationship(back_populates="notes")

    __table_args__ = (
        CheckConstraint(
            "note_type IN ('OPERATIONAL', 'HANDOVER_RECORD', 'FIRST_AID_ACTION', 'DISPATCHER_LOG')",
            name="check_incident_note_type",
        ),
    )
