"""Privacy Governance, Consent, and Jordan PDPL Compliance SQLAlchemy models."""

import uuid
from datetime import UTC, datetime

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    text,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class ConsentRecord(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Explicit citizen consent record pursuant to Jordan Personal Data Protection Law (PDPL)."""

    __tablename__ = "consent_records"

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    consent_purpose: Mapped[str] = mapped_column(String(50), nullable=False)
    is_granted: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    granted_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(UTC),
        nullable=False,
    )
    revoked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    ip_address_hash: Mapped[str] = mapped_column(String(64), nullable=False)
    user_agent: Mapped[str | None] = mapped_column(String(255), nullable=True)

    __table_args__ = (
        Index(
            "uq_user_active_consent",
            "user_id",
            "consent_purpose",
            unique=True,
            postgresql_where=text("is_granted = true AND revoked_at IS NULL"),
        ),
        CheckConstraint(
            "consent_purpose IN ('EMERGENCY_TELEMETRY', 'NON_URGENT_HEALTH_PROFILE', 'EMERGENCY_CONTACT_NOTIFY', 'ANONYMIZED_QUALITY_METRICS')",
            name="check_consent_purpose",
        ),
    )


class PrivacyRequest(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Subject access, erasure, or rectification requests under Jordan PDPL."""

    __tablename__ = "privacy_requests"

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    request_type: Mapped[str] = mapped_column(String(30), nullable=False)
    status: Mapped[str] = mapped_column(String(30), default="RECEIVED", nullable=False)
    requested_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(UTC),
        nullable=False,
    )
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    fulfillment_notes: Mapped[str | None] = mapped_column(Text, nullable=True)

    __table_args__ = (
        CheckConstraint(
            "request_type IN ('DATA_EXPORT', 'RIGHT_TO_ERASURE', 'RECTIFICATION', 'CONSENT_WITHDRAWAL')",
            name="check_privacy_request_type",
        ),
        CheckConstraint(
            "status IN ('RECEIVED', 'UNDER_REVIEW', 'FULFILLED', 'REJECTED_LEGAL_OVERRIDE')",
            name="check_privacy_request_status",
        ),
    )


class DataRetentionRecord(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """System-level data purge schedule and statutory retention tracking."""

    __tablename__ = "data_retention_records"

    table_name: Mapped[str] = mapped_column(String(100), unique=True, nullable=False)
    retention_period_days: Mapped[int] = mapped_column(Integer, nullable=False)
    last_purged_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    records_purged_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    purge_status: Mapped[str] = mapped_column(String(30), default="ACTIVE", nullable=False)

    __table_args__ = (
        CheckConstraint("retention_period_days >= 0", name="check_positive_retention_days"),
    )
