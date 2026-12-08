"""Pydantic schemas for MED-RESCUE First Aid Center, Clinical Reviews, and Protocol Versioning."""

import uuid
from datetime import datetime

from pydantic import BaseModel, Field, field_validator


class FirstAidCategorySummary(BaseModel):
    """Categorization for first-aid protocols with bilingual labels and counts."""

    id: uuid.UUID
    code: str
    name_ar: str
    name_en: str
    icon_name: str
    display_order: int = 0
    article_count: int = 0

    class Config:
        from_attributes = True


class FirstAidStep(BaseModel):
    """Structured step-by-step clinical first aid action."""

    step_number: int = Field(..., ge=1, le=30, description="Sequential step index")
    title_ar: str = Field(..., min_length=2, max_length=150)
    title_en: str = Field(..., min_length=2, max_length=150)
    instruction_ar: str = Field(..., min_length=5, max_length=1000)
    instruction_en: str = Field(..., min_length=5, max_length=1000)
    icon_name: str | None = None
    time_seconds: int | None = None


class MedicalReference(BaseModel):
    """Accredited medical citation or guidelines reference."""

    title: str = Field(..., min_length=3, max_length=250)
    organization: str = Field(..., min_length=2, max_length=150)
    year: int | None = None
    url: str | None = None


class MedicalReviewerSummary(BaseModel):
    """Verified clinical reviewer credentials from Jordan Medical Association."""

    id: uuid.UUID
    full_name: str
    syndicate_id: str
    clinical_specialty: str
    is_active_reviewer: bool = True
    is_verified: bool = False
    verification_status: str = "PENDING_VERIFICATION"

    class Config:
        from_attributes = True


class FirstAidArticleSummary(BaseModel):
    """Lightweight article payload for category browsing and search results."""

    id: uuid.UUID
    category_id: uuid.UUID
    category_code: str
    category_name_ar: str
    category_name_en: str
    slug: str
    title_ar: str
    title_en: str
    summary_ar: str
    summary_en: str
    target_audience: str
    review_status: str
    current_version: int
    is_published: bool
    last_reviewed_at: datetime | None = None
    review_valid_until: datetime | None = None
    is_review_expired: bool = False
    reviewer_name: str | None = None
    reviewer_specialty: str | None = None
    reviewer_syndicate_id: str | None = None

    class Config:
        from_attributes = True


class FirstAidArticleDetail(FirstAidArticleSummary):
    """Comprehensive clinical protocol payload with steps, contraindications, and citations."""

    emergency_warning_ar: str
    emergency_warning_en: str
    approved_steps: list[FirstAidStep] = []
    actions_to_avoid_ar: list[str] = []
    actions_to_avoid_en: list[str] = []
    escalation_instructions_ar: str
    escalation_instructions_en: str
    references: list[MedicalReference] = []
    disclaimer_ar: str
    disclaimer_en: str = (
        "MED-RESCUE first aid instructions are bystander emergency support measures only, "
        "not a clinical diagnosis, and are not a substitute for professional medical care. "
        "In life-threatening situations, dial Civil Defense 911 immediately."
    )
    reviewer: MedicalReviewerSummary | None = None


class CreateFirstAidArticleRequest(BaseModel):
    """Draft payload for authoring clinical first-aid instructions."""

    category_code: str
    slug: str = Field(..., min_length=3, max_length=100)
    title_ar: str = Field(..., min_length=3, max_length=200)
    title_en: str = Field(..., min_length=3, max_length=200)
    summary_ar: str = Field(..., min_length=10, max_length=500)
    summary_en: str = Field(..., min_length=10, max_length=500)
    target_audience: str = Field(default="GENERAL_PUBLIC")
    emergency_warning_ar: str = Field(..., min_length=5)
    emergency_warning_en: str = Field(..., min_length=5)
    approved_steps: list[FirstAidStep]
    actions_to_avoid_ar: list[str]
    actions_to_avoid_en: list[str]
    escalation_instructions_ar: str = Field(..., min_length=5)
    escalation_instructions_en: str = Field(..., min_length=5)
    references: list[MedicalReference]

    @field_validator("slug")
    @classmethod
    def validate_slug(cls, v: str) -> str:
        clean = v.lower().strip()
        if not clean.replace("-", "").isalnum():
            raise ValueError("Slug must contain only alphanumeric characters and hyphens.")
        return clean


class ClinicalReviewRequest(BaseModel):
    """Official clinical audit sign-off by an accredited emergency physician."""

    review_status: str = Field(..., description="'APPROVED', 'CHANGES_REQUIRED', or 'REJECTED'")
    clinical_comments: str = Field(..., min_length=5, max_length=2000)
    syndicate_id: str = Field(
        ..., min_length=3, max_length=50, description="Jordan Medical Association ID"
    )
    clinical_specialty: str = Field(..., min_length=3, max_length=100)
    valid_days: int = Field(
        default=365, ge=30, le=730, description="Review validity duration in days"
    )

    @field_validator("review_status")
    @classmethod
    def validate_status(cls, v: str) -> str:
        upper = v.upper()
        if upper not in {"APPROVED", "CHANGES_REQUIRED", "REJECTED"}:
            raise ValueError("review_status must be 'APPROVED', 'CHANGES_REQUIRED', or 'REJECTED'")
        return upper


class RegisterReviewerRequest(BaseModel):
    """Registration request for a clinical reviewer account."""

    user_id: uuid.UUID
    syndicate_id: str = Field(
        ..., min_length=3, max_length=50, description="Jordan Medical Association Registration ID"
    )
    clinical_specialty: str = Field(..., min_length=3, max_length=100)


class VerifyReviewerRequest(BaseModel):
    """Administrative credential verification action for medical reviewer."""

    action: str = Field(..., description="'VERIFY', 'SUSPEND', or 'REVOKE'")
    verification_notes: str | None = Field(default=None, max_length=500)

    @field_validator("action")
    @classmethod
    def validate_action(cls, v: str) -> str:
        upper = v.upper()
        if upper not in {"VERIFY", "SUSPEND", "REVOKE"}:
            raise ValueError("Action must be 'VERIFY', 'SUSPEND', or 'REVOKE'")
        return upper


class VersionRollbackRequest(BaseModel):
    """Request to rollback protocol to an approved historical version."""

    target_version: int = Field(..., ge=1, description="Target version number to restore")
    rollback_reason: str = Field(
        ..., min_length=5, max_length=500, description="Audit reason for version rollback"
    )
