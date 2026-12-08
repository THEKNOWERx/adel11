"""Emergency Incident Management and Responder Dispatch SQLAlchemy models."""

import uuid
from datetime import UTC, datetime
from typing import TYPE_CHECKING, Any

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    String,
    Text,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, PostGISGeometry, TimestampMixin, UUIDPrimaryKeyMixin

if TYPE_CHECKING:
    from app.models.facilities import HealthcareFacility
    from app.models.identity import Organization, ResponderProfile


class Incident(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Emergency assistance request entity."""

    __tablename__ = "incidents"

    idempotency_key: Mapped[str] = mapped_column(
        String(64), unique=True, index=True, nullable=False
    )
    reporter_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    citizen_user_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    status: Mapped[str] = mapped_column(String(30), default="SUBMITTED", nullable=False, index=True)
    category: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    severity_level: Mapped[str] = mapped_column(String(20), default="ESI_2", nullable=False)
    governorate: Mapped[str] = mapped_column(
        String(50), default="Amman", nullable=False, index=True
    )
    source: Mapped[str] = mapped_column(
        String(50), default="IN_APP_INCIDENT_RECORD", nullable=False, index=True
    )
    assigned_organization_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("organizations.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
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
    cdd_reference_number: Mapped[str | None] = mapped_column(
        String(50), nullable=True
    )  # CDD 911 dispatch ticket ID
    resolved_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True, index=True
    )
    cancellation_reason: Mapped[str | None] = mapped_column(String(255), nullable=True)
    cancelled_by_user_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    cancelled_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    version: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    is_simulated: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False, index=True)

    # On-demand medical transport (ride-hailing style) fields
    service_type: Mapped[str] = mapped_column(
        String(30), default="EMERGENCY_AMBULANCE", nullable=False, index=True
    )
    dropoff_latitude: Mapped[float | None] = mapped_column(Numeric(10, 7), nullable=True)
    dropoff_longitude: Mapped[float | None] = mapped_column(Numeric(10, 7), nullable=True)
    dropoff_label: Mapped[str | None] = mapped_column(String(255), nullable=True)
    scheduled_for: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    trip_distance_km: Mapped[float | None] = mapped_column(Numeric(7, 2), nullable=True)
    estimated_fare_jod: Mapped[float | None] = mapped_column(Numeric(8, 2), nullable=True)
    final_fare_jod: Mapped[float | None] = mapped_column(Numeric(8, 2), nullable=True)
    payment_method: Mapped[str] = mapped_column(String(20), default="CASH", nullable=False)
    citizen_rating: Mapped[int | None] = mapped_column(Integer, nullable=True)
    citizen_rating_comment: Mapped[str | None] = mapped_column(String(500), nullable=True)

    # Relationships
    location: Mapped["IncidentLocation | None"] = relationship(
        back_populates="incident", uselist=False, cascade="all, delete-orphan"
    )
    assignments: Mapped[list["IncidentAssignment"]] = relationship(
        back_populates="incident", cascade="all, delete-orphan"
    )
    status_history: Mapped[list["IncidentStatusHistory"]] = relationship(
        back_populates="incident", cascade="all, delete-orphan"
    )
    notes: Mapped[list["IncidentNote"]] = relationship(
        back_populates="incident", cascade="all, delete-orphan"
    )
    destination_facility: Mapped["HealthcareFacility | None"] = relationship("HealthcareFacility")
    assigned_organization: Mapped["Organization | None"] = relationship("Organization")

    @property
    def current_status(self) -> str:
        return self.status

    @current_status.setter
    def current_status(self, val: str) -> None:
        self.status = val

    __table_args__ = (
        CheckConstraint(
            "status IN ('SUBMITTED', 'PENDING_REVIEW', 'UNDER_REVIEW', 'APPROVED', 'ASSIGNED', 'ACCEPTED', 'EN_ROUTE', 'ARRIVED', 'IN_PROGRESS', 'COMPLETED', 'REJECTED', 'CANCELLED', 'TRIAGED', 'SEARCHING_RESPONDERS', 'RESPONDER_ASSIGNED', 'RESPONDER_EN_ROUTE', 'ON_SCENE', 'HANDOVER_TO_CDD', 'ESCALATED_TO_CDD', 'RESOLVED', 'FALSE_ALARM')",
            name="check_incident_status",
        ),
        CheckConstraint(
            "category IN ('CARDIAC', 'TRAUMA', 'RESPIRATORY', 'BURNS', 'CHOKING', 'ALLERGIC', 'SEIZURE', 'STROKE', 'UNCONSCIOUS', 'ROAD_TRAFFIC', 'OTHER', 'CARDIAC_CHEST_PAIN', 'RESPIRATORY_DISTRESS', 'CHOKING_AIRWAY', 'TRAUMA_HEAVY_BLEEDING', 'POISONING_ENVENOMATION', 'UNCONSCIOUS_FAINTING', 'PEDIATRIC_EMERGENCY')",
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
        CheckConstraint(
            "service_type IN ('EMERGENCY_AMBULANCE', 'PATIENT_TRANSPORT')",
            name="check_incident_service_type",
        ),
        CheckConstraint("payment_method IN ('CASH')", name="check_incident_payment_method"),
        CheckConstraint(
            "citizen_rating IS NULL OR (citizen_rating >= 1 AND citizen_rating <= 5)",
            name="check_incident_citizen_rating",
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
    assignment_status: Mapped[str] = mapped_column(
        String(30), default="OFFERED", nullable=False, index=True
    )
    offered_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(UTC), nullable=False
    )
    responded_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    distance_meters_at_offer: Mapped[int] = mapped_column(Integer, nullable=False)

    incident: Mapped["Incident"] = relationship(back_populates="assignments")
    responder: Mapped["ResponderProfile"] = relationship("ResponderProfile")

    __table_args__ = (
        Index(
            "uq_incident_responder_assignment", "incident_id", "responder_profile_id", unique=True
        ),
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
        default=lambda: datetime.now(UTC),
        nullable=False,
    )

    incident: Mapped["Incident"] = relationship(back_populates="status_history")

    __table_args__ = (
        CheckConstraint(
            "from_status IS NULL OR from_status IN ('SUBMITTED', 'PENDING_REVIEW', 'UNDER_REVIEW', 'APPROVED', 'ASSIGNED', 'ACCEPTED', 'EN_ROUTE', 'ARRIVED', 'IN_PROGRESS', 'COMPLETED', 'REJECTED', 'CANCELLED', 'TRIAGED', 'SEARCHING_RESPONDERS', 'RESPONDER_ASSIGNED', 'RESPONDER_EN_ROUTE', 'ON_SCENE', 'HANDOVER_TO_CDD', 'ESCALATED_TO_CDD', 'RESOLVED', 'FALSE_ALARM')",
            name="check_history_from_status",
        ),
        CheckConstraint(
            "to_status IN ('SUBMITTED', 'PENDING_REVIEW', 'UNDER_REVIEW', 'APPROVED', 'ASSIGNED', 'ACCEPTED', 'EN_ROUTE', 'ARRIVED', 'IN_PROGRESS', 'COMPLETED', 'REJECTED', 'CANCELLED', 'TRIAGED', 'SEARCHING_RESPONDERS', 'RESPONDER_ASSIGNED', 'RESPONDER_EN_ROUTE', 'ON_SCENE', 'HANDOVER_TO_CDD', 'ESCALATED_TO_CDD', 'RESOLVED', 'FALSE_ALARM')",
            name="check_history_to_status",
        ),
    )


class DutySession(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Authorized work shift / duty session for accredited responders."""

    __tablename__ = "duty_sessions"

    responder_profile_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("responder_profiles.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    organization_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("organizations.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    started_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(UTC),
        nullable=False,
    )
    scheduled_end_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
    )
    ended_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    status: Mapped[str] = mapped_column(
        String(30),
        default="ACTIVE",
        nullable=False,
        index=True,
    )
    consent_granted: Mapped[bool] = mapped_column(
        Boolean,
        default=True,
        nullable=False,
    )
    consent_recorded_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(UTC),
        nullable=False,
    )
    operating_radius_meters: Mapped[int] = mapped_column(
        Integer,
        default=5000,
        nullable=False,
    )
    termination_reason: Mapped[str | None] = mapped_column(
        String(255),
        nullable=True,
    )
    ended_by_user_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    last_location_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    __table_args__ = (
        CheckConstraint(
            "status IN ('ACTIVE', 'ENDED', 'EXPIRED', 'REVOKED')",
            name="check_duty_session_status",
        ),
        CheckConstraint(
            "scheduled_end_at > started_at",
            name="check_duty_session_times",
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
    duty_session_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("duty_sessions.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    latitude: Mapped[float] = mapped_column(Numeric(10, 7), nullable=False)
    longitude: Mapped[float] = mapped_column(Numeric(10, 7), nullable=False)
    geom: Mapped[Any] = mapped_column(PostGISGeometry("POINT", 4326), nullable=False)
    accuracy_meters: Mapped[float | None] = mapped_column(Numeric(6, 2), nullable=True)
    speed_kmh: Mapped[float | None] = mapped_column(Numeric(5, 2), nullable=True)
    bearing_degrees: Mapped[float | None] = mapped_column(Numeric(5, 2), nullable=True)
    recorded_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(UTC),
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
