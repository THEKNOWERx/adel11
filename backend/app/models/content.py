"""Medical Content, Clinical Review, and First-Aid Guide SQLAlchemy models."""

import uuid
from datetime import UTC, datetime
from typing import TYPE_CHECKING, Any

from sqlalchemy import Boolean, CheckConstraint, DateTime, ForeignKey, Index, Integer, String, Text
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin, UUIDPrimaryKeyMixin

if TYPE_CHECKING:
    from app.models.identity import User


class FirstAidCategory(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Categorization for first-aid protocols (e.g. Trauma, Cardiac, Respiratory, Environmental)."""

    __tablename__ = "first_aid_categories"

    code: Mapped[str] = mapped_column(String(50), unique=True, index=True, nullable=False)
    name_ar: Mapped[str] = mapped_column(String(100), nullable=False)
    name_en: Mapped[str] = mapped_column(String(100), nullable=False)
    icon_name: Mapped[str] = mapped_column(String(50), nullable=False)
    display_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    articles: Mapped[list["FirstAidArticle"]] = relationship(
        back_populates="category", cascade="all, delete-orphan"
    )


class FirstAidArticle(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """MoH-certified emergency first-aid instruction guides."""

    __tablename__ = "first_aid_articles"

    category_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("first_aid_categories.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    slug: Mapped[str] = mapped_column(String(100), unique=True, index=True, nullable=False)
    title_ar: Mapped[str] = mapped_column(String(200), nullable=False)
    title_en: Mapped[str] = mapped_column(String(200), nullable=False)
    summary_ar: Mapped[str] = mapped_column(Text, nullable=False)
    summary_en: Mapped[str] = mapped_column(Text, nullable=False)
    content_markdown_ar: Mapped[str] = mapped_column(Text, nullable=False)
    content_markdown_en: Mapped[str] = mapped_column(Text, nullable=False)
    disclaimer_ar: Mapped[str] = mapped_column(Text, nullable=False)
    current_version: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    is_published: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, index=True)

    # Content Architecture Extensions
    target_audience: Mapped[str] = mapped_column(
        String(50), default="GENERAL_PUBLIC", nullable=False
    )
    emergency_warning_ar: Mapped[str] = mapped_column(Text, default="", nullable=False)
    emergency_warning_en: Mapped[str] = mapped_column(Text, default="", nullable=False)
    approved_steps: Mapped[Any] = mapped_column(JSONB, default=list, nullable=False)
    actions_to_avoid_ar: Mapped[Any] = mapped_column(JSONB, default=list, nullable=False)
    actions_to_avoid_en: Mapped[Any] = mapped_column(JSONB, default=list, nullable=False)
    escalation_instructions_ar: Mapped[str] = mapped_column(Text, default="", nullable=False)
    escalation_instructions_en: Mapped[str] = mapped_column(Text, default="", nullable=False)
    references_list: Mapped[Any] = mapped_column(JSONB, default=list, nullable=False)
    review_status: Mapped[str] = mapped_column(
        String(30), default="DRAFT", nullable=False, index=True
    )
    last_reviewed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    review_valid_until: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True, index=True
    )
    reviewed_by_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("medical_reviewers.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )

    category: Mapped["FirstAidCategory"] = relationship(back_populates="articles")
    reviewer: Mapped["MedicalReviewer | None"] = relationship(
        "MedicalReviewer", foreign_keys=[reviewed_by_id]
    )
    reviews: Mapped[list["MedicalReview"]] = relationship(
        back_populates="article", cascade="all, delete-orphan"
    )
    versions: Mapped[list["ContentVersion"]] = relationship(
        back_populates="article", cascade="all, delete-orphan"
    )

    __table_args__ = (
        CheckConstraint(
            "review_status IN ('DRAFT', 'CLINICAL_REVIEW', 'APPROVED', 'PUBLISHED', 'REVIEW_EXPIRED', 'ARCHIVED')",
            name="check_article_review_status",
        ),
    )


class MedicalReviewer(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Accredited clinical reviewer registered with the Jordan Medical Association."""

    __tablename__ = "medical_reviewers"

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
    )
    syndicate_id: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    clinical_specialty: Mapped[str] = mapped_column(String(100), nullable=False)
    is_active_reviewer: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    # Credential Verification Fields
    is_verified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, index=True)
    verification_status: Mapped[str] = mapped_column(
        String(30),
        default="PENDING_VERIFICATION",
        nullable=False,
        index=True,
    )
    verified_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    verified_by_user_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )

    user: Mapped["User"] = relationship("User", foreign_keys=[user_id])
    verified_by: Mapped["User | None"] = relationship("User", foreign_keys=[verified_by_user_id])
    reviews: Mapped[list["MedicalReview"]] = relationship(back_populates="reviewer")

    __table_args__ = (
        CheckConstraint(
            "verification_status IN ('PENDING_VERIFICATION', 'VERIFIED', 'SUSPENDED', 'REVOKED')",
            name="check_reviewer_verification_status",
        ),
    )


class MedicalReview(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Formal audit sign-off by an emergency physician verifying clinical safety."""

    __tablename__ = "medical_reviews"

    article_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("first_aid_articles.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    reviewer_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("medical_reviewers.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    version_reviewed: Mapped[int] = mapped_column(Integer, nullable=False)
    review_status: Mapped[str] = mapped_column(String(30), nullable=False)
    clinical_comments: Mapped[str | None] = mapped_column(Text, nullable=True)
    reviewed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(UTC),
        nullable=False,
    )
    valid_until: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    article: Mapped["FirstAidArticle"] = relationship(back_populates="reviews")
    reviewer: Mapped["MedicalReviewer"] = relationship(back_populates="reviews")

    __table_args__ = (
        CheckConstraint(
            "review_status IN ('APPROVED', 'CHANGES_REQUIRED', 'REJECTED')",
            name="check_review_status",
        ),
    )


class ContentVersion(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Immutable archive of historical content revisions."""

    __tablename__ = "content_versions"

    article_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("first_aid_articles.id", ondelete="CASCADE"),
        nullable=False,
    )
    version_number: Mapped[int] = mapped_column(Integer, nullable=False)
    content_hash: Mapped[str] = mapped_column(String(64), nullable=False)  # SHA-256
    bundle_etag: Mapped[str] = mapped_column(String(64), nullable=False)
    change_summary: Mapped[str] = mapped_column(String(255), nullable=False)
    content_snapshot: Mapped[Any] = mapped_column(JSONB, nullable=True)

    article: Mapped["FirstAidArticle"] = relationship(back_populates="versions")

    __table_args__ = (Index("uq_article_version", "article_id", "version_number", unique=True),)
