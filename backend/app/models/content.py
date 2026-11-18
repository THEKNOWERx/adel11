"""Medical Content, Clinical Review, and First-Aid Guide SQLAlchemy models."""

from datetime import datetime, timezone
import uuid
from sqlalchemy import Boolean, CheckConstraint, DateTime, ForeignKey, Index, Integer, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.models.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class FirstAidCategory(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Categorization for first-aid protocols (e.g. Trauma, Cardiac, Respiratory, Environmental)."""

    __tablename__ = "first_aid_categories"

    code: Mapped[str] = mapped_column(String(50), unique=True, index=True, nullable=False)
    name_ar: Mapped[str] = mapped_column(String(100), nullable=False)
    name_en: Mapped[str] = mapped_column(String(100), nullable=False)
    icon_name: Mapped[str] = mapped_column(String(50), nullable=False)
    display_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    articles: Mapped[list["FirstAidArticle"]] = relationship(back_populates="category", cascade="all, delete-orphan")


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

    category: Mapped["FirstAidCategory"] = relationship(back_populates="articles")
    reviews: Mapped[list["MedicalReview"]] = relationship(back_populates="article", cascade="all, delete-orphan")
    versions: Mapped[list["ContentVersion"]] = relationship(back_populates="article", cascade="all, delete-orphan")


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

    user: Mapped["User"] = relationship("User")
    reviews: Mapped[list["MedicalReview"]] = relationship(back_populates="reviewer")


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
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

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

    article: Mapped["FirstAidArticle"] = relationship(back_populates="versions")

    __table_args__ = (
        Index("uq_article_version", "article_id", "version_number", unique=True),
    )
