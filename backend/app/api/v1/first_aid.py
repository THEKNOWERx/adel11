"""First Aid Protocols and Clinical Review API Routes for MED-RESCUE Jordan."""

import uuid
from typing import Any

from fastapi import APIRouter, Depends, Query, Request, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db_session
from app.permissions.rbac import AuthenticatedUser, SystemRole, require_role
from app.schemas.common import ApiResponseEnvelope
from app.schemas.content import (
    ClinicalReviewRequest,
    CreateFirstAidArticleRequest,
    FirstAidArticleDetail,
    FirstAidArticleSummary,
    FirstAidCategorySummary,
    RegisterReviewerRequest,
    VerifyReviewerRequest,
    VersionRollbackRequest,
)
from app.services.first_aid_service import FirstAidService

router = APIRouter(prefix="/first-aid", tags=["First Aid Center & Clinical Guidelines"])


@router.get(
    "/categories",
    response_model=ApiResponseEnvelope[list[FirstAidCategorySummary]],
    summary="Get official First Aid categories and published protocol counts",
    status_code=status.HTTP_200_OK,
)
async def get_first_aid_categories(
    request: Request,
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[list[FirstAidCategorySummary]]:
    """Returns official first aid categories (CPR, Choking, Bleeding, Burns, Fractures, Seizures, etc.)."""
    correlation_id = getattr(request.state, "correlation_id", "fa-cat")
    categories = await FirstAidService.get_categories(db=db)
    return ApiResponseEnvelope(
        success=True,
        data=categories,
        correlationId=correlation_id,
    )


@router.get(
    "/articles",
    response_model=ApiResponseEnvelope[list[FirstAidArticleSummary]],
    summary="List certified, published first-aid protocols with bilingual search",
    status_code=status.HTTP_200_OK,
)
async def list_first_aid_articles(
    request: Request,
    category: str | None = Query(
        default=None, description="Category code (e.g. 'cpr-cardiac', 'burns')"
    ),
    q: str | None = Query(default=None, description="Bilingual search term in Arabic or English"),
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[list[FirstAidArticleSummary]]:
    """Retrieves only APPROVED and PUBLISHED clinical articles for citizens and first responders."""
    correlation_id = getattr(request.state, "correlation_id", "fa-list")
    articles = await FirstAidService.get_published_articles(
        category_code=category,
        query=q,
        db=db,
    )
    return ApiResponseEnvelope(
        success=True,
        data=articles,
        correlationId=correlation_id,
    )


@router.get(
    "/articles/{slug}",
    response_model=ApiResponseEnvelope[FirstAidArticleDetail],
    summary="Get detailed first-aid protocol with step instructions, contraindications, and citations",
    status_code=status.HTTP_200_OK,
)
async def get_first_aid_article_detail(
    slug: str,
    request: Request,
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[FirstAidArticleDetail]:
    """Retrieves verified step-by-step instructions, red flag warnings, and reviewer credentials."""
    correlation_id = getattr(request.state, "correlation_id", "fa-dtl")
    detail = await FirstAidService.get_article_by_slug(slug=slug, db=db)
    return ApiResponseEnvelope(
        success=True,
        data=detail,
        correlationId=correlation_id,
    )


@router.post(
    "/articles",
    response_model=ApiResponseEnvelope[dict[str, Any]],
    summary="Author a new first-aid draft protocol (Clinical Supervisors / Admins)",
    status_code=status.HTTP_201_CREATED,
)
async def create_first_aid_draft(
    payload: CreateFirstAidArticleRequest,
    request: Request,
    current_user: AuthenticatedUser = Depends(
        require_role(SystemRole.SYSTEM_ADMIN, SystemRole.MEDICAL_SUPERVISOR)
    ),
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[dict[str, Any]]:
    """Creates an article in DRAFT status. Prohibits publication until clinical review is completed."""
    correlation_id = getattr(request.state, "correlation_id", "fa-draft")
    article = await FirstAidService.create_article_draft(payload=payload, db=db)
    return ApiResponseEnvelope(
        success=True,
        data={
            "id": str(article.id),
            "slug": article.slug,
            "review_status": article.review_status,
            "message": "Draft created successfully. Submit for clinical review to proceed.",
        },
        correlationId=correlation_id,
    )


@router.post(
    "/articles/{article_id}/submit-review",
    response_model=ApiResponseEnvelope[dict[str, Any]],
    summary="Submit protocol for clinical review (DRAFT -> CLINICAL_REVIEW)",
    status_code=status.HTTP_200_OK,
)
async def submit_for_review(
    article_id: uuid.UUID,
    request: Request,
    current_user: AuthenticatedUser = Depends(
        require_role(SystemRole.SYSTEM_ADMIN, SystemRole.MEDICAL_SUPERVISOR)
    ),
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[dict[str, Any]]:
    """Transitions draft to CLINICAL_REVIEW status awaiting physician sign-off."""
    correlation_id = getattr(request.state, "correlation_id", "fa-subm")
    article = await FirstAidService.submit_for_clinical_review(article_id=article_id, db=db)
    return ApiResponseEnvelope(
        success=True,
        data={
            "id": str(article.id),
            "slug": article.slug,
            "review_status": article.review_status,
        },
        correlationId=correlation_id,
    )


@router.post(
    "/articles/{article_id}/review",
    response_model=ApiResponseEnvelope[dict[str, Any]],
    summary="Formal clinical review audit sign-off by accredited emergency physician",
    status_code=status.HTTP_200_OK,
)
async def review_first_aid_article(
    article_id: uuid.UUID,
    payload: ClinicalReviewRequest,
    request: Request,
    current_user: AuthenticatedUser = Depends(
        require_role(SystemRole.SYSTEM_ADMIN, SystemRole.MEDICAL_SUPERVISOR)
    ),
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[dict[str, Any]]:
    """Conducts clinical sign-off, recording Jordan Medical Association Syndicate ID and specialty."""
    correlation_id = getattr(request.state, "correlation_id", "fa-rev")
    article = await FirstAidService.review_article(
        article_id=article_id,
        reviewer_user_id=current_user.user_id,
        payload=payload,
        db=db,
    )
    return ApiResponseEnvelope(
        success=True,
        data={
            "id": str(article.id),
            "slug": article.slug,
            "review_status": article.review_status,
            "reviewed_at": article.last_reviewed_at.isoformat()
            if article.last_reviewed_at
            else None,
        },
        correlationId=correlation_id,
    )


@router.post(
    "/articles/{article_id}/publish",
    response_model=ApiResponseEnvelope[dict[str, Any]],
    summary="Publish approved clinical protocol to production application",
    status_code=status.HTTP_200_OK,
)
async def publish_first_aid_article(
    article_id: uuid.UUID,
    request: Request,
    current_user: AuthenticatedUser = Depends(
        require_role(SystemRole.SYSTEM_ADMIN, SystemRole.MEDICAL_SUPERVISOR)
    ),
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[dict[str, Any]]:
    """Transitions APPROVED article to PUBLISHED. Rejects unreviewed or draft content."""
    correlation_id = getattr(request.state, "correlation_id", "fa-pub")
    article = await FirstAidService.publish_article(
        article_id=article_id,
        publisher_user_id=current_user.user_id,
        db=db,
    )
    return ApiResponseEnvelope(
        success=True,
        data={
            "id": str(article.id),
            "slug": article.slug,
            "review_status": article.review_status,
            "is_published": article.is_published,
            "version": article.current_version,
            "message": "Protocol published to production application successfully.",
        },
        correlationId=correlation_id,
    )


@router.post(
    "/reviewers/register",
    response_model=ApiResponseEnvelope[dict[str, Any]],
    summary="Register a medical reviewer account (Pending Verification)",
    status_code=status.HTTP_201_CREATED,
)
async def register_medical_reviewer(
    payload: RegisterReviewerRequest,
    request: Request,
    current_user: AuthenticatedUser = Depends(
        require_role(SystemRole.SYSTEM_ADMIN, SystemRole.MEDICAL_SUPERVISOR)
    ),
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[dict[str, Any]]:
    """Registers an emergency physician reviewer profile in PENDING_VERIFICATION status."""
    correlation_id = getattr(request.state, "correlation_id", "rev-reg")
    reviewer = await FirstAidService.register_reviewer(
        user_id=payload.user_id,
        syndicate_id=payload.syndicate_id,
        clinical_specialty=payload.clinical_specialty,
        db=db,
    )
    return ApiResponseEnvelope(
        success=True,
        data={
            "id": str(reviewer.id),
            "user_id": str(reviewer.user_id),
            "syndicate_id": reviewer.syndicate_id,
            "clinical_specialty": reviewer.clinical_specialty,
            "is_verified": reviewer.is_verified,
            "verification_status": reviewer.verification_status,
            "message": "Reviewer profile registered in PENDING_VERIFICATION status.",
        },
        correlationId=correlation_id,
    )


@router.post(
    "/reviewers/{reviewer_id}/verify",
    response_model=ApiResponseEnvelope[dict[str, Any]],
    summary="Admin verification of physician credentials with Jordan Medical Association",
    status_code=status.HTTP_200_OK,
)
async def verify_medical_reviewer(
    reviewer_id: uuid.UUID,
    payload: VerifyReviewerRequest,
    request: Request,
    current_user: AuthenticatedUser = Depends(require_role(SystemRole.SYSTEM_ADMIN)),
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[dict[str, Any]]:
    """Admin verifies, suspends, or revokes reviewer credentials following JMA Syndicate verification."""
    correlation_id = getattr(request.state, "correlation_id", "rev-ver")
    reviewer = await FirstAidService.verify_reviewer_credentials(
        reviewer_id=reviewer_id,
        admin_user_id=current_user.user_id,
        action=payload.action,
        notes=payload.verification_notes,
        db=db,
    )
    return ApiResponseEnvelope(
        success=True,
        data={
            "id": str(reviewer.id),
            "is_verified": reviewer.is_verified,
            "verification_status": reviewer.verification_status,
            "action_applied": payload.action,
            "message": f"Reviewer verification updated to {reviewer.verification_status}.",
        },
        correlationId=correlation_id,
    )


@router.post(
    "/articles/{article_id}/rollback",
    response_model=ApiResponseEnvelope[dict[str, Any]],
    summary="Rollback protocol to an approved historical version (resets to DRAFT)",
    status_code=status.HTTP_200_OK,
)
async def rollback_first_aid_article(
    article_id: uuid.UUID,
    payload: VersionRollbackRequest,
    request: Request,
    current_user: AuthenticatedUser = Depends(
        require_role(SystemRole.SYSTEM_ADMIN, SystemRole.MEDICAL_SUPERVISOR)
    ),
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[dict[str, Any]]:
    """Restores snapshot content from target version. Sets status to DRAFT for re-approval."""
    correlation_id = getattr(request.state, "correlation_id", "fa-roll")
    article = await FirstAidService.rollback_article_version(
        article_id=article_id,
        target_version=payload.target_version,
        reason=payload.rollback_reason,
        actor_user_id=current_user.user_id,
        db=db,
    )
    return ApiResponseEnvelope(
        success=True,
        data={
            "id": str(article.id),
            "slug": article.slug,
            "review_status": article.review_status,
            "current_version": article.current_version,
            "is_published": article.is_published,
            "message": f"Article rolled back to content of version {payload.target_version}. Re-review required.",
        },
        correlationId=correlation_id,
    )


@router.post(
    "/articles/check-expirations",
    response_model=ApiResponseEnvelope[dict[str, Any]],
    summary="Trigger automatic expiration sweep for outdated protocols",
    status_code=status.HTTP_200_OK,
)
async def sweep_article_expirations(
    request: Request,
    current_user: AuthenticatedUser = Depends(
        require_role(SystemRole.SYSTEM_ADMIN, SystemRole.MEDICAL_SUPERVISOR)
    ),
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[dict[str, Any]]:
    """Sweeps all published articles whose review_valid_until has passed and moves them to REVIEW_EXPIRED."""
    correlation_id = getattr(request.state, "correlation_id", "fa-exp-sweep")
    count = await FirstAidService.check_and_expire_reviews(db=db)
    return ApiResponseEnvelope(
        success=True,
        data={
            "expired_articles_unpublished": count,
            "message": f"Expiration sweep complete. {count} articles moved to REVIEW_EXPIRED.",
        },
        correlationId=correlation_id,
    )
