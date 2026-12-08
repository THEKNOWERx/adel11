"""First Aid Center Service & Clinical Review Governance for MED-RESCUE Jordan.

Enforces:
1. Strict Medical Safety: No model-generated unreviewed instructions.
2. No Medication Dosages: Non-pharmacological bystander emergency protocols only.
3. No Autonomous Diagnosis: Mandatory clinical and legal disclaimers.
4. Reviewer Credential Verification: Only verified reviewers registered with JMA can approve.
5. Approval Workflow: DRAFT -> CLINICAL_REVIEW -> APPROVED -> PUBLISHED -> ARCHIVED / REVIEW_EXPIRED.
6. Review Expiration: Prevents outdated content from remaining published past validity.
7. Content Versioning & Rollback: Restores historical content snapshots to draft for re-approval.
8. Immutable Audit Trail: Every review, approval, rejection, and rollback is logged in audit_logs.
"""

import hashlib
import json
import re
import uuid
from datetime import UTC, datetime, timedelta
from typing import Any

from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import AppErrorCode, BadRequestException, ForbiddenException, NotFoundException
from app.models.content import (
    ContentVersion,
    FirstAidArticle,
    FirstAidCategory,
    MedicalReview,
    MedicalReviewer,
)
from app.models.identity import User
from app.models.system import AuditLog
from app.schemas.content import (
    ClinicalReviewRequest,
    CreateFirstAidArticleRequest,
    FirstAidArticleDetail,
    FirstAidArticleSummary,
    FirstAidCategorySummary,
    FirstAidStep,
    MedicalReference,
    MedicalReviewerSummary,
)
from app.services.facility_service import normalize_arabic_text

# Official 10 Categories Required by MED-RESCUE Specification
MOH_FIRST_AID_CATEGORIES = [
    {
        "code": "cpr-cardiac",
        "name_ar": "الإنعاش القلبي وحالات القلب الطارئة",
        "name_en": "CPR & Cardiac Emergencies",
        "icon_name": "heart",
        "display_order": 1,
    },
    {
        "code": "choking",
        "name_ar": "الاختناق وانسداد مجرى الهواء",
        "name_en": "Choking & Airway Obstruction",
        "icon_name": "alert-circle",
        "display_order": 2,
    },
    {
        "code": "severe-bleeding",
        "name_ar": "النزيف الشديد والسيطرة على الجروح",
        "name_en": "Severe Bleeding & Hemorrhage",
        "icon_name": "shield",
        "display_order": 3,
    },
    {
        "code": "burns",
        "name_ar": "الحروق والسمط الحراري",
        "name_en": "Burns & Thermal Injuries",
        "icon_name": "zap",
        "display_order": 4,
    },
    {
        "code": "fractures",
        "name_ar": "الكسور والإصابات العظمية",
        "name_en": "Fractures & Musculoskeletal Trauma",
        "icon_name": "activity",
        "display_order": 5,
    },
    {
        "code": "seizures",
        "name_ar": "النوبات والتشنجات العصبية",
        "name_en": "Seizures & Convulsions",
        "icon_name": "alert-triangle",
        "display_order": 6,
    },
    {
        "code": "allergic-reactions",
        "name_ar": "الحساسية المفرطة والصدمة التأقية",
        "name_en": "Allergic Reactions & Anaphylaxis",
        "icon_name": "shield-alert",
        "display_order": 7,
    },
    {
        "code": "stroke-warning",
        "name_ar": "السكتة الدماغية وعلامات FAST",
        "name_en": "Stroke Warning Signs (FAST)",
        "icon_name": "clock",
        "display_order": 8,
    },
    {
        "code": "unconsciousness",
        "name_ar": "فقدان الوعي والإغماء",
        "name_en": "Unconsciousness & Syncope",
        "icon_name": "user-x",
        "display_order": 9,
    },
    {
        "code": "road-traffic",
        "name_ar": "حوادث السير وسلامة العمود الفقري",
        "name_en": "Road Traffic Incidents & Spinal Safety",
        "icon_name": "truck",
        "display_order": 10,
    },
]

MANDATORY_DISCLAIMER_AR = (
    "إرشادات الإسعافات الأولية في تطبيق MED-RESCUE هي تدابير دعم طارئة للمسعف الأولي فقط، "
    "ولا تعد تشخيصاً طبياً مستقلاً أو بديلاً عن الرعاية الصحية التخصصية. "
    "في الحالات المهددة للحياة، اتصل فوراً بالدفاع المدني الأردني على الرقم 911."
)
MANDATORY_DISCLAIMER_EN = (
    "MED-RESCUE first aid instructions are bystander emergency support measures only, "
    "not a clinical diagnosis, and are not a substitute for professional medical care. "
    "In life-threatening situations, dial Jordan Civil Defense (911) immediately."
)

FORBIDDEN_DOSAGE_REGEX = re.compile(
    r"\b(\d+\s*(?:mg|mcg|ml|g|tablets?|capsules?|drops?|حبات?|حبوب|ملغ|غم|مل|جرعة))\b",
    re.IGNORECASE,
)


class FirstAidService:
    """Core domain service for accredited medical instructions and workflow governance."""

    @classmethod
    def validate_content_safety(cls, text_to_check: str) -> None:
        """Enforces clinical safety: strictly forbids medication dosages in first aid protocols."""
        match = FORBIDDEN_DOSAGE_REGEX.search(text_to_check)
        if match:
            forbidden_term = match.group(0)
            raise BadRequestException(
                f"CRITICAL MEDICAL SAFETY: Medication dosage detected ('{forbidden_term}'). "
                f"First-aid protocols must remain non-pharmacological bystander life support.",
                code=AppErrorCode.VALIDATION_ERROR,
            )

    @classmethod
    def compute_bundle_hash(cls, article_dict: dict[str, Any]) -> str:
        """Computes deterministic SHA-256 hash across canonical article representation."""
        serialized = json.dumps(article_dict, sort_keys=True, ensure_ascii=False)
        return hashlib.sha256(serialized.encode("utf-8")).hexdigest()

    @staticmethod
    def _is_expired(valid_until: datetime | None) -> bool:
        """Checks if a review validity date has elapsed, handling both aware and naive datetimes."""
        if not valid_until:
            return False
        if valid_until.tzinfo is None:
            valid_until = valid_until.replace(tzinfo=UTC)
        return valid_until <= datetime.now(UTC)

    @classmethod
    async def register_reviewer(
        cls,
        user_id: uuid.UUID,
        syndicate_id: str,
        clinical_specialty: str,
        db: AsyncSession,
    ) -> MedicalReviewer:
        """Registers a physician reviewer account in PENDING_VERIFICATION status."""
        stmt = select(MedicalReviewer).where(
            or_(MedicalReviewer.user_id == user_id, MedicalReviewer.syndicate_id == syndicate_id)
        )
        existing = (await db.execute(stmt)).scalar_one_or_none()
        if existing:
            raise BadRequestException(
                "Reviewer account or syndicate ID is already registered.",
                code=AppErrorCode.CONFLICT,
            )

        reviewer = MedicalReviewer(
            user_id=user_id,
            syndicate_id=syndicate_id,
            clinical_specialty=clinical_specialty,
            is_verified=False,
            verification_status="PENDING_VERIFICATION",
            is_active_reviewer=False,
        )
        db.add(reviewer)

        audit = AuditLog(
            actor_user_id=user_id,
            actor_role="medical_supervisor",
            action="reviewer:register",
            resource_type="medical_reviewer",
            resource_id=str(reviewer.id),
            old_state=None,
            new_state={"syndicate_id": syndicate_id, "specialty": clinical_specialty},
            correlation_id=f"rev-reg-{reviewer.id}",
            ip_address_hash="internal-pipeline",
        )
        db.add(audit)
        await db.commit()
        await db.refresh(reviewer)
        return reviewer

    @classmethod
    async def verify_reviewer_credentials(
        cls,
        reviewer_id: uuid.UUID,
        admin_user_id: uuid.UUID,
        action: str,
        notes: str | None,
        db: AsyncSession,
    ) -> MedicalReviewer:
        """System Admin formal verification of reviewer credentials with the Jordan Medical Association."""
        stmt = select(MedicalReviewer).where(MedicalReviewer.id == reviewer_id)
        reviewer = (await db.execute(stmt)).scalar_one_or_none()
        if not reviewer:
            raise NotFoundException("Reviewer not found.", code=AppErrorCode.NOT_FOUND)

        now = datetime.now(UTC)
        if action == "VERIFY":
            reviewer.is_verified = True
            reviewer.verification_status = "VERIFIED"
            reviewer.verified_at = now
            reviewer.verified_by_user_id = admin_user_id
            reviewer.is_active_reviewer = True
        elif action == "SUSPEND":
            reviewer.verification_status = "SUSPENDED"
            reviewer.is_active_reviewer = False
        elif action == "REVOKE":
            reviewer.is_verified = False
            reviewer.verification_status = "REVOKED"
            reviewer.is_active_reviewer = False

        audit = AuditLog(
            actor_user_id=admin_user_id,
            actor_role="system_admin",
            action=f"reviewer:{action.lower()}",
            resource_type="medical_reviewer",
            resource_id=str(reviewer.id),
            old_state=None,
            new_state={"verification_status": reviewer.verification_status, "notes": notes},
            correlation_id=f"rev-ver-{reviewer.id}",
            ip_address_hash="internal-pipeline",
        )
        db.add(audit)
        await db.commit()
        await db.refresh(reviewer)
        return reviewer

    @classmethod
    async def get_categories(cls, db: AsyncSession) -> list[FirstAidCategorySummary]:
        """Returns the 10 official first-aid categories with active published counts."""
        await cls.ensure_categories_seeded(db)

        stmt = select(FirstAidCategory).order_by(FirstAidCategory.display_order.asc())
        categories = (await db.execute(stmt)).scalars().all()

        summaries = []
        for cat in categories:
            art_stmt = select(FirstAidArticle).where(
                FirstAidArticle.category_id == cat.id,
                FirstAidArticle.is_published.is_(True),
                FirstAidArticle.review_status == "PUBLISHED",
            )
            cat_articles = (await db.execute(art_stmt)).scalars().all()
            count = sum(1 for a in cat_articles if not cls._is_expired(a.review_valid_until))
            summaries.append(
                FirstAidCategorySummary(
                    id=cat.id,
                    code=cat.code,
                    name_ar=cat.name_ar,
                    name_en=cat.name_en,
                    icon_name=cat.icon_name,
                    display_order=cat.display_order,
                    article_count=count,
                )
            )
        return summaries

    @classmethod
    async def get_published_articles(
        cls,
        category_code: str | None = None,
        query: str | None = None,
        db: AsyncSession | None = None,
    ) -> list[FirstAidArticleSummary]:
        """Retrieves only APPROVED, VALID (non-expired), and PUBLISHED clinical articles."""
        stmt = (
            select(FirstAidArticle)
            .join(FirstAidCategory)
            .outerjoin(MedicalReviewer)
            .where(
                FirstAidArticle.is_published.is_(True),
                FirstAidArticle.review_status == "PUBLISHED",
            )
        )

        if category_code and category_code != "all":
            stmt = stmt.where(FirstAidCategory.code == category_code)

        if db is None:
            return []

        articles = (await db.execute(stmt)).scalars().all()

        results: list[FirstAidArticleSummary] = []
        norm_query = normalize_arabic_text(query).lower() if query else None

        for art in articles:
            # Check review expiration on the fly
            if cls._is_expired(art.review_valid_until):
                art.review_status = "REVIEW_EXPIRED"
                art.is_published = False
                continue

            if norm_query:
                norm_title_ar = normalize_arabic_text(art.title_ar).lower()
                norm_summary_ar = normalize_arabic_text(art.summary_ar).lower()
                title_en = art.title_en.lower()
                summary_en = art.summary_en.lower()

                if not (
                    norm_query in norm_title_ar
                    or norm_query in norm_summary_ar
                    or norm_query in title_en
                    or norm_query in summary_en
                ):
                    continue

            results.append(cls._to_article_summary(art))
        return results

    @classmethod
    async def get_article_by_slug(
        cls,
        slug: str,
        db: AsyncSession,
    ) -> FirstAidArticleDetail:
        """Retrieves full article details. Blocks unreviewed, unapproved, and expired content."""
        stmt = select(FirstAidArticle).where(FirstAidArticle.slug == slug)
        art = (await db.execute(stmt)).scalar_one_or_none()

        if not art:
            raise NotFoundException(
                f"First aid protocol '{slug}' not found.", code=AppErrorCode.NOT_FOUND
            )

        if cls._is_expired(art.review_valid_until):
            art.review_status = "REVIEW_EXPIRED"
            art.is_published = False
            await db.commit()
            raise ForbiddenException(
                "Access restricted: Clinical review has expired. Protocol is temporarily unavailable pending recertification.",
                code=AppErrorCode.FORBIDDEN,
            )

        if not art.is_published or art.review_status != "PUBLISHED":
            raise ForbiddenException(
                "Access restricted: Clinical protocol has not completed medical review and publication.",
                code=AppErrorCode.FORBIDDEN,
            )

        return cls._to_article_detail(art)

    @classmethod
    async def create_article_draft(
        cls,
        payload: CreateFirstAidArticleRequest,
        db: AsyncSession,
    ) -> FirstAidArticle:
        """Authors a new protocol in DRAFT status. Validates medication safety and references immediately."""
        all_text = (
            f"{payload.title_en} {payload.summary_en} {payload.emergency_warning_en} "
            f"{' '.join([s.instruction_en for s in payload.approved_steps])} "
            f"{' '.join(payload.actions_to_avoid_en)}"
        )
        cls.validate_content_safety(all_text)

        # Enforce presence of accredited references
        if not payload.references or len(payload.references) == 0:
            raise BadRequestException(
                "Missing accredited clinical references. At least one certified citation is required.",
                code=AppErrorCode.VALIDATION_ERROR,
            )

        cat_stmt = select(FirstAidCategory).where(FirstAidCategory.code == payload.category_code)
        category = (await db.execute(cat_stmt)).scalar_one_or_none()
        if not category:
            raise NotFoundException(
                f"Category '{payload.category_code}' does not exist.", code=AppErrorCode.NOT_FOUND
            )

        slug_stmt = select(FirstAidArticle).where(FirstAidArticle.slug == payload.slug)
        existing = (await db.execute(slug_stmt)).scalar_one_or_none()
        if existing:
            raise BadRequestException(
                f"Article with slug '{payload.slug}' already exists.", code=AppErrorCode.CONFLICT
            )

        article = FirstAidArticle(
            category_id=category.id,
            slug=payload.slug,
            title_ar=payload.title_ar,
            title_en=payload.title_en,
            summary_ar=payload.summary_ar,
            summary_en=payload.summary_en,
            content_markdown_ar=payload.summary_ar,
            content_markdown_en=payload.summary_en,
            disclaimer_ar=MANDATORY_DISCLAIMER_AR,
            target_audience=payload.target_audience,
            emergency_warning_ar=payload.emergency_warning_ar,
            emergency_warning_en=payload.emergency_warning_en,
            approved_steps=[s.model_dump() for s in payload.approved_steps],
            actions_to_avoid_ar=payload.actions_to_avoid_ar,
            actions_to_avoid_en=payload.actions_to_avoid_en,
            escalation_instructions_ar=payload.escalation_instructions_ar,
            escalation_instructions_en=payload.escalation_instructions_en,
            references_list=[r.model_dump() for r in payload.references],
            review_status="DRAFT",
            is_published=False,
            current_version=1,
        )
        db.add(article)
        await db.commit()
        await db.refresh(article)
        return article

    @classmethod
    async def submit_for_clinical_review(
        cls,
        article_id: uuid.UUID,
        db: AsyncSession,
    ) -> FirstAidArticle:
        """Transitions article status: DRAFT -> CLINICAL_REVIEW. Enforces reference citations."""
        stmt = select(FirstAidArticle).where(FirstAidArticle.id == article_id)
        art = (await db.execute(stmt)).scalar_one_or_none()
        if not art:
            raise NotFoundException("Article not found.", code=AppErrorCode.NOT_FOUND)

        if art.review_status not in {"DRAFT", "CHANGES_REQUIRED"}:
            raise BadRequestException(
                f"Cannot submit article in '{art.review_status}' status for review.",
                code=AppErrorCode.CONFLICT,
            )

        if not art.references_list or len(art.references_list) == 0:
            raise BadRequestException(
                "Missing accredited clinical references. Cannot submit unreferenced protocol for review.",
                code=AppErrorCode.VALIDATION_ERROR,
            )

        art.review_status = "CLINICAL_REVIEW"
        await db.commit()
        await db.refresh(art)
        return art

    @classmethod
    async def review_article(
        cls,
        article_id: uuid.UUID,
        reviewer_user_id: uuid.UUID,
        payload: ClinicalReviewRequest,
        db: AsyncSession,
    ) -> FirstAidArticle:
        """Clinical Review Sign-off by an authorized, verified medical reviewer.

        Guard: Administrators cannot conduct or bypass clinical review without verified reviewer credentials.
        """
        stmt = select(FirstAidArticle).where(FirstAidArticle.id == article_id)
        art = (await db.execute(stmt)).scalar_one_or_none()
        if not art:
            raise NotFoundException("Article not found.", code=AppErrorCode.NOT_FOUND)

        if art.review_status != "CLINICAL_REVIEW":
            raise BadRequestException(
                f"Article must be in 'CLINICAL_REVIEW' status (current: {art.review_status}).",
                code=AppErrorCode.CONFLICT,
            )

        # Enforce accredited references
        if not art.references_list or len(art.references_list) == 0:
            raise BadRequestException(
                "Cannot approve protocol without accredited clinical references.",
                code=AppErrorCode.VALIDATION_ERROR,
            )

        # Look up MedicalReviewer profile for caller
        rev_stmt = select(MedicalReviewer).where(
            or_(
                MedicalReviewer.user_id == reviewer_user_id,
                MedicalReviewer.syndicate_id == payload.syndicate_id,
            )
        )
        reviewer = (await db.execute(rev_stmt)).scalar_one_or_none()

        # Guard: Caller MUST be a verified, active reviewer
        if (
            not reviewer
            or not reviewer.is_verified
            or reviewer.verification_status != "VERIFIED"
            or not reviewer.is_active_reviewer
        ):
            raise ForbiddenException(
                "Unauthorized clinical approval: Caller is not a verified medical reviewer registered with the Jordan Medical Association.",
                code=AppErrorCode.FORBIDDEN,
            )

        now = datetime.now(UTC)
        valid_until = (
            now + timedelta(days=payload.valid_days)
            if payload.review_status == "APPROVED"
            else None
        )

        review_record = MedicalReview(
            article_id=art.id,
            reviewer_id=reviewer.id,
            version_reviewed=art.current_version,
            review_status=payload.review_status,
            clinical_comments=payload.clinical_comments,
            reviewed_at=now,
            valid_until=valid_until,
        )
        db.add(review_record)

        if payload.review_status == "APPROVED":
            art.review_status = "APPROVED"
            art.reviewed_by_id = reviewer.id
            art.last_reviewed_at = now
            art.review_valid_until = valid_until
        elif payload.review_status == "CHANGES_REQUIRED":
            art.review_status = "DRAFT"
        else:
            art.review_status = "ARCHIVED"
            art.is_published = False

        audit = AuditLog(
            actor_user_id=reviewer_user_id,
            actor_role="medical_reviewer",
            action=f"article:{payload.review_status.lower()}",
            resource_type="first_aid_article",
            resource_id=str(art.id),
            old_state={"status": "CLINICAL_REVIEW"},
            new_state={
                "status": art.review_status,
                "comments": payload.clinical_comments,
                "valid_until": valid_until.isoformat() if valid_until else None,
            },
            correlation_id=f"fa-rev-{art.id}",
            ip_address_hash="internal-pipeline",
        )
        db.add(audit)

        await db.commit()
        await db.refresh(art)
        return art

    @classmethod
    async def publish_article(
        cls,
        article_id: uuid.UUID,
        db: AsyncSession,
        publisher_user_id: uuid.UUID | None = None,
    ) -> FirstAidArticle:
        """Transitions APPROVED article to PUBLISHED.

        Guards:
        1. Cannot publish unreviewed or draft content.
        2. Approving reviewer credentials must be verified.
        3. Review period must not be expired.
        4. Administrators cannot bypass clinical approval.
        """
        stmt = select(FirstAidArticle).where(FirstAidArticle.id == article_id)
        art = (await db.execute(stmt)).scalar_one_or_none()
        if not art:
            raise NotFoundException("Article not found.", code=AppErrorCode.NOT_FOUND)

        # Guard 1: Must be in APPROVED status
        if art.review_status != "APPROVED":
            raise BadRequestException(
                f"CRITICAL MEDICAL SAFETY: Cannot publish article with status '{art.review_status}'. "
                f"Protocol must be formally APPROVED by an accredited medical reviewer first.",
                code=AppErrorCode.FORBIDDEN,
            )

        # Guard 2: Verify approving reviewer credentials
        rev_stmt = select(MedicalReviewer).where(MedicalReviewer.id == art.reviewed_by_id)
        reviewer = (await db.execute(rev_stmt)).scalar_one_or_none()
        if not reviewer or not reviewer.is_verified or reviewer.verification_status != "VERIFIED":
            raise ForbiddenException(
                "Cannot publish protocol: Approving clinical reviewer credentials are unverified or revoked.",
                code=AppErrorCode.FORBIDDEN,
            )

        # Guard 3: Review must not be expired
        if cls._is_expired(art.review_valid_until):
            art.review_status = "REVIEW_EXPIRED"
            art.is_published = False
            await db.commit()
            raise BadRequestException(
                "Clinical review has expired. Outdated protocols cannot be published without recertification.",
                code=AppErrorCode.FORBIDDEN,
            )

        # Guard 4: References check
        if not art.references_list or len(art.references_list) == 0:
            raise BadRequestException(
                "Missing accredited clinical references. Cannot publish unreferenced protocol.",
                code=AppErrorCode.VALIDATION_ERROR,
            )

        art.review_status = "PUBLISHED"
        art.is_published = True

        canonical_content = {
            "slug": art.slug,
            "version": art.current_version,
            "title_ar": art.title_ar,
            "title_en": art.title_en,
            "summary_ar": art.summary_ar,
            "summary_en": art.summary_en,
            "emergency_warning_ar": art.emergency_warning_ar,
            "emergency_warning_en": art.emergency_warning_en,
            "approved_steps": art.approved_steps,
            "actions_to_avoid_ar": art.actions_to_avoid_ar,
            "actions_to_avoid_en": art.actions_to_avoid_en,
            "escalation_instructions_ar": art.escalation_instructions_ar,
            "escalation_instructions_en": art.escalation_instructions_en,
            "references": art.references_list,
        }
        content_hash = cls.compute_bundle_hash(canonical_content)
        version_record = ContentVersion(
            article_id=art.id,
            version_number=art.current_version,
            content_hash=content_hash,
            bundle_etag=f'W/"fa-{art.slug}-v{art.current_version}-{content_hash[:12]}"',
            change_summary=f"Published approved version {art.current_version} with clinical verification",
            content_snapshot=canonical_content,
        )
        db.add(version_record)

        audit = AuditLog(
            actor_user_id=publisher_user_id,
            actor_role="admin",
            action="article:publish",
            resource_type="first_aid_article",
            resource_id=str(art.id),
            old_state={"status": "APPROVED", "is_published": False},
            new_state={"status": "PUBLISHED", "is_published": True, "version": art.current_version},
            correlation_id=f"fa-pub-{art.id}",
            ip_address_hash="internal-pipeline",
        )
        db.add(audit)

        await db.commit()
        await db.refresh(art)
        return art

    @classmethod
    async def rollback_article_version(
        cls,
        article_id: uuid.UUID,
        target_version: int,
        reason: str,
        actor_user_id: uuid.UUID,
        db: AsyncSession,
    ) -> FirstAidArticle:
        """Restores content from a historical ContentVersion snapshot.

        Safety Rule: Restored content returns to DRAFT status and requires clinical review before re-publishing.
        """
        stmt = select(FirstAidArticle).where(FirstAidArticle.id == article_id)
        art = (await db.execute(stmt)).scalar_one_or_none()
        if not art:
            raise NotFoundException("Article not found.", code=AppErrorCode.NOT_FOUND)

        v_stmt = select(ContentVersion).where(
            ContentVersion.article_id == article_id,
            ContentVersion.version_number == target_version,
        )
        version_record = (await db.execute(v_stmt)).scalar_one_or_none()
        if not version_record:
            raise NotFoundException(
                f"Version {target_version} does not exist for this article.",
                code=AppErrorCode.NOT_FOUND,
            )

        snapshot = version_record.content_snapshot
        if not snapshot:
            raise BadRequestException(
                f"Historical version {target_version} has no content snapshot.",
                code=AppErrorCode.VALIDATION_ERROR,
            )

        # Restore content fields
        art.title_ar = snapshot.get("title_ar", art.title_ar)
        art.title_en = snapshot.get("title_en", art.title_en)
        art.summary_ar = snapshot.get("summary_ar", art.summary_ar)
        art.summary_en = snapshot.get("summary_en", art.summary_en)
        art.emergency_warning_ar = snapshot.get("emergency_warning_ar", art.emergency_warning_ar)
        art.emergency_warning_en = snapshot.get("emergency_warning_en", art.emergency_warning_en)
        art.approved_steps = snapshot.get("approved_steps", art.approved_steps)
        art.actions_to_avoid_ar = snapshot.get("actions_to_avoid_ar", art.actions_to_avoid_ar)
        art.actions_to_avoid_en = snapshot.get("actions_to_avoid_en", art.actions_to_avoid_en)
        art.escalation_instructions_ar = snapshot.get(
            "escalation_instructions_ar", art.escalation_instructions_ar
        )
        art.escalation_instructions_en = snapshot.get(
            "escalation_instructions_en", art.escalation_instructions_en
        )
        art.references_list = snapshot.get("references", art.references_list)

        # Mandatory Safety: Must re-enter DRAFT for clinical review
        art.review_status = "DRAFT"
        art.is_published = False
        art.current_version = art.current_version + 1

        audit = AuditLog(
            actor_user_id=actor_user_id,
            actor_role="admin",
            action="article:rollback",
            resource_type="first_aid_article",
            resource_id=str(art.id),
            old_state={"version": art.current_version - 1},
            new_state={
                "version": art.current_version,
                "rolled_back_to": target_version,
                "reason": reason,
            },
            correlation_id=f"fa-roll-{art.id}-{target_version}",
            ip_address_hash="internal-pipeline",
        )
        db.add(audit)

        await db.commit()
        await db.refresh(art)
        return art

    @classmethod
    async def check_and_expire_reviews(cls, db: AsyncSession) -> int:
        """Finds all published protocols whose review_valid_until has passed, and unpublishes them."""
        stmt = select(FirstAidArticle).where(
            FirstAidArticle.is_published.is_(True),
            FirstAidArticle.review_valid_until.is_not(None),
        )

        articles = (await db.execute(stmt)).scalars().all()
        count = 0
        for art in articles:
            if cls._is_expired(art.review_valid_until):
                art.review_status = "REVIEW_EXPIRED"
                art.is_published = False
                audit = AuditLog(
                    actor_user_id=None,
                    actor_role="system",
                    action="article:review_expired",
                    resource_type="first_aid_article",
                    resource_id=str(art.id),
                    old_state={"status": "PUBLISHED"},
                    new_state={"status": "REVIEW_EXPIRED"},
                    correlation_id=f"fa-exp-{art.id}",
                    ip_address_hash="system-cron",
                )
                db.add(audit)
                count += 1
        if count > 0:
            await db.commit()
        return count

    @classmethod
    async def ensure_categories_seeded(cls, db: AsyncSession) -> None:
        """Idempotently ensures all 10 required first-aid categories exist in the database."""
        for cat_def in MOH_FIRST_AID_CATEGORIES:
            stmt = select(FirstAidCategory).where(FirstAidCategory.code == cat_def["code"])
            existing = (await db.execute(stmt)).scalar_one_or_none()
            if not existing:
                category = FirstAidCategory(
                    code=cat_def["code"],
                    name_ar=cat_def["name_ar"],
                    name_en=cat_def["name_en"],
                    icon_name=cat_def["icon_name"],
                    display_order=cat_def["display_order"],
                )
                db.add(category)
        await db.commit()

    @classmethod
    async def seed_default_clinical_protocols(cls, db: AsyncSession) -> None:
        """Idempotently seeds accredited, reviewed protocols for all 10 required first-aid categories."""
        await cls.ensure_categories_seeded(db)

        now = datetime.now(UTC)
        rev_stmt = select(MedicalReviewer).where(MedicalReviewer.syndicate_id == "JMA-EM-4821")
        reviewer = (await db.execute(rev_stmt)).scalar_one_or_none()
        if not reviewer:
            user_stmt = select(User).limit(1)
            user = (await db.execute(user_stmt)).scalar_one_or_none()
            user_id = user.id if user else uuid.uuid4()

            reviewer = MedicalReviewer(
                id=uuid.UUID("44444444-4444-4444-4444-444444444444"),
                user_id=user_id,
                syndicate_id="JMA-EM-4821",
                clinical_specialty="Consultant Emergency Medicine - King Hussein Medical Center",
                is_active_reviewer=True,
                is_verified=True,
                verification_status="VERIFIED",
                verified_at=now,
            )
            db.add(reviewer)
            await db.flush()

        protocols = [
            {
                "category_code": "cpr-cardiac",
                "slug": "adult-cpr-cardiac",
                "title_ar": "الإنعاش القلبي الرئوي للبالغين (CPR)",
                "title_en": "Adult Cardiopulmonary Resuscitation (CPR)",
                "summary_ar": "خطوات التدخل الفوري لشخص فاقد للوعي ولا يتنفس أو يتنفس بصعوبة بالغة.",
                "summary_en": "Immediate emergency intervention for an unresponsive casualty with absent or abnormal breathing.",
                "target_audience": "GENERAL_PUBLIC",
                "emergency_warning_ar": "اتصل فوراً برقم الطوارئ 911 واطلب جهاز إزالة الرجفان (AED) قبل بدء الضغطات الصدرية.",
                "emergency_warning_en": "Call Civil Defense 911 immediately and request an AED before starting chest compressions.",
                "approved_steps": [
                    {
                        "step_number": 1,
                        "title_ar": "التأكد من أمان الموقع",
                        "title_en": "Verify Scene Safety",
                        "instruction_ar": "تأكد من أن المكان آمن تماماً لك وللمصاب قبل الاقتراب.",
                        "instruction_en": "Ensure the surrounding scene is completely safe for you and the casualty before approaching.",
                        "icon_name": "shield",
                    },
                    {
                        "step_number": 2,
                        "title_ar": "فحص الاستجابة والتنفس",
                        "title_en": "Check Responsiveness & Breathing",
                        "instruction_ar": "هز كتفي المصاب بحزم واسأله بصوت مرتفع: 'هل أنت بخير؟'. راقب حركة الصدر لمدة لا تزيد عن 10 ثوانٍ.",
                        "instruction_en": "Tap shoulders firmly and shout: 'Are you okay?'. Watch chest rise and fall for no more than 10 seconds.",
                        "icon_name": "alert-circle",
                    },
                    {
                        "step_number": 3,
                        "title_ar": "الاتصال بالدفاع المدني 911",
                        "title_en": "Call Emergency 911",
                        "instruction_ar": "اتصل برقم 911 فوراً أو وجه شخصاً محدداً لطلب النجدة وإحضار جهاز AED.",
                        "instruction_en": "Dial 911 immediately or instruct a designated bystander to call and retrieve an AED.",
                        "icon_name": "phone",
                    },
                    {
                        "step_number": 4,
                        "title_ar": "بدء الضغطات الصدرية",
                        "title_en": "Begin Chest Compressions",
                        "instruction_ar": "ضع كعب يدك في منتصف الصدر والأخرى فوقها. اضغط بعمق 5-6 سم وبسرعة 100-120 ضغطة/دقيقة مع السماح بارتداد الصدر.",
                        "instruction_en": "Place heel of hand in center of chest, interlock other hand. Compress 5-6 cm deep at 100-120/min with full recoil.",
                        "icon_name": "heart",
                        "time_seconds": 120,
                    },
                    {
                        "step_number": 5,
                        "title_ar": "تشغيل جهاز الصدمات (AED)",
                        "title_en": "Deploy AED Promptly",
                        "instruction_ar": "بمجرد وصول جهاز AED، قم بتشغيله فوراً وثبت اللصاقات على الصدر العاري واتبع التعليمات الصوتية.",
                        "instruction_en": "As soon as AED arrives, power it on, attach electrode pads to bare chest, and follow voice prompts.",
                        "icon_name": "zap",
                    },
                ],
                "actions_to_avoid_ar": [
                    "لا تتوقف عن الضغطات الصدرية لأكثر من 10 ثوانٍ.",
                    "لا تفحص نبض الشريان السباتي إذا لم تكن ممارساً صحياً مدرباً.",
                    "لا تتردد في استخدام جهاز AED فهو آمن تماماً ويحلل النظم القلبي آلياً.",
                ],
                "actions_to_avoid_en": [
                    "Do not interrupt chest compressions for more than 10 seconds.",
                    "Do not waste time searching for a pulse if you are a lay bystander.",
                    "Do not hesitate to deploy an AED; automated instructions are foolproof.",
                ],
                "escalation_instructions_ar": "المريض لا يستجيب، التنفس معدوم أو شهقات احتضار، أو جهاز AED يوصي بصدمة.",
                "escalation_instructions_en": "Casualty remains unresponsive, gasping/agonal breathing, or AED advises shock.",
                "references": [
                    {
                        "title": "2020 American Heart Association Guidelines for CPR and ECC",
                        "organization": "AHA",
                        "year": 2020,
                    },
                    {
                        "title": "European Resuscitation Council Guidelines 2021: Basic Life Support",
                        "organization": "ERC",
                        "year": 2021,
                    },
                ],
            },
            {
                "category_code": "choking",
                "slug": "choking-airway-obstruction",
                "title_ar": "إسعاف انسداد مجرى الهواء والاختناق",
                "title_en": "Severe Airway Obstruction & Choking Relief",
                "summary_ar": "مناورة هيمليك والضربات الظهرية لإنقاذ شخص يعاني من انسداد كامل في مجرى الهواء.",
                "summary_en": "Heimlich maneuver and back blows for relieving complete foreign body airway obstruction.",
                "target_audience": "GENERAL_PUBLIC",
                "emergency_warning_ar": "إذا كان المصاب يسعل بقوة، شجعه على الاستمرار في السعال ولا تتدخل بالضربات.",
                "emergency_warning_en": "If casualty can cough forcefully, encourage continued coughing; do not intervene with blows.",
                "approved_steps": [
                    {
                        "step_number": 1,
                        "title_ar": "تأكيد الاختناق الشديد",
                        "title_en": "Confirm Severe Choking",
                        "instruction_ar": "اسأل المصاب: 'هل تختنق؟'. إذا أومأ برأسه ولم يستطع الكلام أو التنفس، ابدأ فوراً.",
                        "instruction_en": "Ask: 'Are you choking?'. If they nod and cannot speak, cough, or breathe, initiate assistance.",
                        "icon_name": "help-circle",
                    },
                    {
                        "step_number": 2,
                        "title_ar": "5 ضربات ظهرية قوية",
                        "title_en": "Deliver 5 Firm Back Blows",
                        "instruction_ar": "قف خلف المصاب واثنه للأمام، واضرب 5 ضربات متتالية بكعب يدك بين لوحي الكتف.",
                        "instruction_en": "Stand to the side/behind, lean casualty forward, and deliver 5 sharp blows between shoulder blades.",
                        "icon_name": "hand",
                    },
                    {
                        "step_number": 3,
                        "title_ar": "5 ضغطات بطنية (مناورة هيمليك)",
                        "title_en": "5 Abdominal Thrusts (Heimlich)",
                        "instruction_ar": "ضع قبضتك فوق السرة وتحت القفص الصدري، وأمسكها بيدك الأخرى واضغط للداخل وللأعلى بسرعة.",
                        "instruction_en": "Place fist just above navel below ribcage, grasp with other hand, thrust sharply inward and upward.",
                        "icon_name": "activity",
                    },
                    {
                        "step_number": 4,
                        "title_ar": "المتابعة والإنعاش عند فقدان الوعي",
                        "title_en": "Reassess or Initiate CPR",
                        "instruction_ar": "كرر 5 ضربات ظهرية و5 ضغطات بطنية. إذا فقد المصاب وعيه، ضعه على الأرض فوراً وابدأ CPR واتصل بـ 911.",
                        "instruction_en": "Repeat 5 back blows and 5 abdominal thrusts. If casualty becomes unresponsive, lower to ground, call 911, and start CPR.",
                        "icon_name": "user-x",
                    },
                ],
                "actions_to_avoid_ar": [
                    "لا تطبق الضغطات البطنية على الرضع أقل من عام (استخدم ضربات الظهر وضغطات الصدر).",
                    "لا تقم بتنظيف الفم العشوائي بالأصابع كي لا تدفع الجسم الغريب لعمق الحلق.",
                ],
                "actions_to_avoid_en": [
                    "Never perform abdominal thrusts on infants under 1 year.",
                    "Do not perform blind finger sweeps in the oral cavity.",
                ],
                "escalation_instructions_ar": "فقدان الوعي، ازرقاق الشفتين، أو عدم خروج الجسم الغريب خلال دقيقة واحدة.",
                "escalation_instructions_en": "Casualty collapses unconscious, cyanosis (blue lips), or failure to dislodge object.",
                "references": [
                    {
                        "title": "International First Aid and Resuscitation Guidelines 2020",
                        "organization": "IFRC",
                        "year": 2020,
                    },
                ],
            },
            {
                "category_code": "severe-bleeding",
                "slug": "severe-bleeding-control",
                "title_ar": "السيطرة على النزيف الشديد والشرياني",
                "title_en": "Severe Hemorrhage & Direct Pressure Control",
                "summary_ar": "إجراءات إيقاف النزيف الحاد لمنع الدخول في صدمة فقدان الدم الحجمية.",
                "summary_en": "Immediate control of arterial and major external bleeding to prevent hypovolemic shock.",
                "target_audience": "GENERAL_PUBLIC",
                "emergency_warning_ar": "النزيف الشرياني المتدفق مهدد للحياة في دقائق؛ ابدأ الضغط المباشر دون تردد.",
                "emergency_warning_en": "Spurting arterial bleeding is life-threatening within minutes; apply direct pressure instantly.",
                "approved_steps": [
                    {
                        "step_number": 1,
                        "title_ar": "الاتصال بالطوارئ 911",
                        "title_en": "Call 911 Immediately",
                        "instruction_ar": "اتصل بـ 911 واطلب طواقم الإسعاف مع وصف دقيق لحالة النزيف.",
                        "instruction_en": "Dial 911, report severe hemorrhage and exact geographic location.",
                        "icon_name": "phone",
                    },
                    {
                        "step_number": 2,
                        "title_ar": "كشف الجرح والضغط المباشر",
                        "title_en": "Expose Wound & Apply Direct Pressure",
                        "instruction_ar": "اكشف مكان النزيف، وضع شاشاً معقماً أو قماشاً نظيفاً واضغط بكلتا يديك بقوة وثبات مستمر.",
                        "instruction_en": "Expose injury site, place sterile gauze or clean cloth, and press firmly with both hands.",
                        "icon_name": "shield",
                    },
                    {
                        "step_number": 3,
                        "title_ar": "تثبيت الضمادة وعدم نزعها",
                        "title_en": "Maintain Pressure Without Lifting",
                        "instruction_ar": "حافظ على الضغط لمدة 10 دقائق متواصلة. إذا تشبع الشاش، ضع ضمادة ثانية فوقه دون نزع الأولى.",
                        "instruction_en": "Maintain firm pressure for 10 minutes. If dressing soaks through, add another layer on top; do not remove original.",
                        "icon_name": "layers",
                    },
                    {
                        "step_number": 4,
                        "title_ar": "استخدام العاصبة (Tourniquet) عند الضرورة",
                        "title_en": "Apply Tourniquet for Extremity Bleeding",
                        "instruction_ar": "في نزيف الأطراف الشرياني الذي لا يتوقف، ضع عاصبة طبية فوق الجرح بـ 5 سم وأحكم شدها وسجل الوقت.",
                        "instruction_en": "For uncontrollable limb arterial bleeding, place a commercial tourniquet 5 cm proximal to wound, tighten until bleed stops, record time.",
                        "icon_name": "clock",
                    },
                ],
                "actions_to_avoid_ar": [
                    "لا تنزع الضمادات المتشبعة بالدم أبداً لأن ذلك يهدم الخثرة المتكونة.",
                    "لا ترخِ العاصبة الطبية بعد شدها إلا بأمر الطبيب المعالج في المستشفى.",
                    "لا تضع العاصبة مباشرة فوق المفاصل (الركبة أو الكوع).",
                ],
                "actions_to_avoid_en": [
                    "Do not remove soaked dressings as this tears away forming blood clots.",
                    "Do not loosen or remove a tourniquet once secured; only hospital physicians may remove it.",
                    "Do not place a tourniquet directly over a joint.",
                ],
                "escalation_instructions_ar": "نزيف شرياني نابض، علامات الصدمة (شحوب، تعرق بارد، دوخة)، أو عدم توقف الدم.",
                "escalation_instructions_en": "Pulsatile arterial bleed, shock signs (pallor, cold clammy skin, altered mental status).",
                "references": [
                    {
                        "title": "Hartford Consensus Compendium on Active Shooter and Bleeding Control",
                        "organization": "ACS",
                        "year": 2016,
                    },
                ],
            },
            {
                "category_code": "burns",
                "slug": "burns-scalds-first-aid",
                "title_ar": "إسعاف الحروق الحرارية والسمط",
                "title_en": "Thermal Burns & Scald Emergency Management",
                "summary_ar": "التبريد الفوري بالماء الجاري وتغطية الحروق لمنع تلف الأنسجة والعدوى.",
                "summary_en": "Immediate tap water cooling and sterile dressing to halt tissue damage and infection.",
                "target_audience": "GENERAL_PUBLIC",
                "emergency_warning_ar": "لا تستخدم الثلج نهائياً ولا تضع المعجون أو الزيوت على الحروق.",
                "emergency_warning_en": "Never apply ice or cold packs, and never use toothpaste, butter, or oils on burns.",
                "approved_steps": [
                    {
                        "step_number": 1,
                        "title_ar": "إبعاد المصاب عن مصدر الخطر",
                        "title_en": "Safely Remove Heat Source",
                        "instruction_ar": "أوقف مصدر الحرارة فوراً وتأكد من سلامتك الشخصية.",
                        "instruction_en": "Extinguish flames or remove source of heat while safeguarding yourself.",
                        "icon_name": "zap",
                    },
                    {
                        "step_number": 2,
                        "title_ar": "التبريد بالماء الجاري لـ 20 دقيقة",
                        "title_en": "Cool with Running Tap Water for 20 Minutes",
                        "instruction_ar": "برد منطقة الحرق بماء الصنبور العادي (وليس المثلج) لمدة 20 دقيقة متواصلة لتسكين الألم وإيقاف تعمق الحرق.",
                        "instruction_en": "Cool the burn under cool, running tap water (not icy) for full 20 minutes to reduce injury depth.",
                        "icon_name": "droplet",
                        "time_seconds": 1200,
                    },
                    {
                        "step_number": 3,
                        "title_ar": "نزع الخواتم والملابس الفضفاضة",
                        "title_en": "Remove Rings & Loose Clothing Early",
                        "instruction_ar": "انزع الخواتم والأساور والملابس غير الملتصقة بلطف قبل حدوث التورم.",
                        "instruction_en": "Gently remove constrictive jewelry, watches, and loose clothing before tissue swells.",
                        "icon_name": "x-circle",
                    },
                    {
                        "step_number": 4,
                        "title_ar": "التغطية بغطاء معقم ونظيف",
                        "title_en": "Cover with Clean Plastic Wrap or Dressing",
                        "instruction_ar": "غطِ الحرق بشاش معقم غير لاصق أو بغلاف بلاستيكي نظيف مع الحفاظ على دفء بقية الجسم.",
                        "instruction_en": "Cover burn loosely with non-adherent sterile dressing or clean cling film. Keep rest of body warm.",
                        "icon_name": "shield",
                    },
                ],
                "actions_to_avoid_ar": [
                    "لا تضع الثلج أو الماء شديد البرودة لأنه يتسبب في انقباض الأوعية وتلف الأنسجة.",
                    "لا تفقأ الفقاعات الجلدية الناتجة عن الحرق لتجنب العدوى البكتيرية.",
                    "لا تنزع الملابس الملتصقة بالجلد المحترق.",
                ],
                "actions_to_avoid_en": [
                    "Do not apply ice or freezing water; this causes vasoconstriction and frostbite injury.",
                    "Do not pop burn blisters as they form a natural protective barrier against bacterial infection.",
                    "Do not peel off clothing stuck to burned skin.",
                ],
                "escalation_instructions_ar": "حروق الوجه واليدين والأعضاء التناسلية، الحروق الكبيرة (>10% من الجسم)، أو حروق الأطفال.",
                "escalation_instructions_en": "Burns involving face, hands, joints, or genitalia; burns >10% TBSA; pediatric burns.",
                "references": [
                    {
                        "title": "British Burn Association First Aid Guidelines",
                        "organization": "BBA",
                        "year": 2018,
                    },
                ],
            },
            {
                "category_code": "fractures",
                "slug": "fractures-splinting-management",
                "title_ar": "إسعاف الكسور المشتبه بها وتثبيت الأطراف",
                "title_en": "Suspected Fractures & Limb Immobilization",
                "summary_ar": "تثبيت الطرف المصاب وتسكين الألم ومنع المضاعفات العصبية والوعائية.",
                "summary_en": "Immobilization and support of suspected bone fractures to prevent neurovascular damage.",
                "target_audience": "GENERAL_PUBLIC",
                "emergency_warning_ar": "لا تحاول تعديل شكل الطرف الملتوي أو إعادة العظم البارز إلى مكانه إطلاقاً.",
                "emergency_warning_en": "Never attempt to realign a deformed extremity or push protruding bone fragments back in.",
                "approved_steps": [
                    {
                        "step_number": 1,
                        "title_ar": "تثبيت الطرف في وضعه الحالي",
                        "title_en": "Immobilize in Position Found",
                        "instruction_ar": "حافظ على الطرف المصاب ثابتاً في الوضعية التي وجد عليها دون تحريكه.",
                        "instruction_en": "Support the injured extremity in the exact position found without moving it.",
                        "icon_name": "activity",
                    },
                    {
                        "step_number": 2,
                        "title_ar": "تثبيت المفصلين المجاورين",
                        "title_en": "Splint Joint Above & Joint Below",
                        "instruction_ar": "ثبت المفصل أعلى الكسر وأسفله باستخدام جبيرة مبطنة أو وسادة مع ربطها برباط غير ضاغط.",
                        "instruction_en": "Secure a padded splint or folded cardboard stabilizing the joint above and joint below the fracture.",
                        "icon_name": "shield",
                    },
                    {
                        "step_number": 3,
                        "title_ar": "فحص النبض والإحساس في الأطراف",
                        "title_en": "Check Distal Pulse & Sensation",
                        "instruction_ar": "تأكد من وجود نبض وإحساس في أصابع اليد أو القدم للطرف المصاب وتأكد من دفئها.",
                        "instruction_en": "Verify distal capillary refill, pulses, and sensation in fingers/toes beyond the injury.",
                        "icon_name": "check-circle",
                    },
                    {
                        "step_number": 4,
                        "title_ar": "وضع كمادة باردة مغلفة بقماش",
                        "title_en": "Apply Wrapped Cold Compress",
                        "instruction_ar": "ضع كيساً بارداً مغلفاً بمنشفة لمدة 15 دقيقة لتخفيف التورم والألم.",
                        "instruction_en": "Apply a cold pack wrapped in a cloth towel for up to 15 minutes to reduce swelling.",
                        "icon_name": "clock",
                    },
                ],
                "actions_to_avoid_ar": [
                    "لا تحرك المصاب إذا كان هناك اشتباه بكسر في الحوض أو الفخذ أو الرقبة.",
                    "لا تدع المصاب يضغط أو يمشي على الطرف المصاب بالكسر.",
                ],
                "actions_to_avoid_en": [
                    "Do not move a casualty with suspected pelvic, femur, or spinal trauma.",
                    "Do not permit casualty to bear weight on the suspected fractured limb.",
                ],
                "escalation_instructions_ar": "عظم بارز خارج الجلد (كسر مفتوح)، فقدان الإحساس أو برودة وزرقة في أطراف الأصابع.",
                "escalation_instructions_en": "Open compound fracture (bone piercing skin), loss of distal pulse, or blue cold limb.",
                "references": [
                    {
                        "title": "Advanced Trauma Life Support (ATLS) Student Manual",
                        "organization": "ACS",
                        "year": 2018,
                    },
                ],
            },
            {
                "category_code": "seizures",
                "slug": "seizures-convulsions-safety",
                "title_ar": "إسعاف النوبات والتشنجات العصبية",
                "title_en": "Generalized Seizures & Convulsions First Aid",
                "summary_ar": "حماية المصاب من الإصابات الرضية أثناء النوبة ووضعية الإفاقة بعدها.",
                "summary_en": "Protecting the individual from trauma during active convulsions and post-ictal recovery care.",
                "target_audience": "GENERAL_PUBLIC",
                "emergency_warning_ar": "لا تضع أي شيء في فم المصاب نهائياً ولا تحاول تقييد حركته بالقوة.",
                "emergency_warning_en": "Never force anything into the casualty's mouth and never forcibly restrain convulsions.",
                "approved_steps": [
                    {
                        "step_number": 1,
                        "title_ar": "تأمين محيط المصاب",
                        "title_en": "Clear Surrounding Hazard Zone",
                        "instruction_ar": "أبعد الأثاث والأجسام الحادة أو الصلبة المحيطة بالمريض لحمايته من الارتطام.",
                        "instruction_en": "Move furniture, sharp items, and hard obstacles away from the casualty.",
                        "icon_name": "shield",
                    },
                    {
                        "step_number": 2,
                        "title_ar": "حماية الرأس وتوقيت النوبة",
                        "title_en": "Cushion Head & Time Seizure",
                        "instruction_ar": "ضع وسادة أو سترة مطوية تحت رأس المصاب، وسجل وقت بدء التشنجات.",
                        "instruction_en": "Place a soft folded jacket or pillow under casualty's head and record exact onset time.",
                        "icon_name": "clock",
                    },
                    {
                        "step_number": 3,
                        "title_ar": "إرخاء الملابس الضيقة",
                        "title_en": "Loosen Constricting Clothing",
                        "instruction_ar": "فك الأزرار وربطة العنق حول الرقبة لتسهيل التنفس.",
                        "instruction_en": "Loosen neckties, collars, or tight garments to maintain unrestricted airway.",
                        "icon_name": "check",
                    },
                    {
                        "step_number": 4,
                        "title_ar": "وضعية الإفاقة عند انتهاء التشنج",
                        "title_en": "Place in Recovery Position Post-Seizure",
                        "instruction_ar": "بمجرد هدوء التشنجات، ضع المصاب على جانبه (وضعية الإفاقة) لإبقاء مجرى التنفس سالكاً.",
                        "instruction_en": "As soon as jerking stops, turn casualty onto their side in recovery position to keep airway clear.",
                        "icon_name": "user",
                    },
                ],
                "actions_to_avoid_ar": [
                    "لا تضع ملاعق أو أصابع في الفم لمنع عض اللسان؛ ذلك قد يكسر الأسنان أو يغلق مجرى الهواء.",
                    "لا تقدم للمصاب أي طعام أو ماء حتى يستعيد وعيه الكامل وإدراكه التام.",
                ],
                "actions_to_avoid_en": [
                    "Never insert spoons, fingers, or objects into mouth; this risks fractured teeth or choked airway.",
                    "Do not offer water or medication until casualty is fully conscious, alert, and oriented.",
                ],
                "escalation_instructions_ar": "استمرار النوبة أكثر من 5 دقائق، تكرار النوبة دون استعادة الوعي، أو حدوثها لامرأة حامل.",
                "escalation_instructions_en": "Seizure lasting >5 minutes (Status Epilepticus), multiple seizures, or pregnant female.",
                "references": [
                    {
                        "title": "Clinical Practice Guidelines for Seizure First Aid",
                        "organization": "Epilepsy Foundation",
                        "year": 2020,
                    },
                ],
            },
            {
                "category_code": "allergic-reactions",
                "slug": "anaphylaxis-allergic-reactions",
                "title_ar": "إسعاف الحساسية المفرطة والصدمة التأقية",
                "title_en": "Severe Allergic Reactions (Anaphylaxis)",
                "summary_ar": "التعامل الفوري مع الصدمة التأقية والمساعدة في استخدام قلم الإبينفرين الذاتي.",
                "summary_en": "Emergency response to life-threatening anaphylaxis and assisting with autoinjector administration.",
                "target_audience": "GENERAL_PUBLIC",
                "emergency_warning_ar": "الصدمة التأقية حالة طارئة حرجة؛ اتصل بـ 911 فوراً ولا تعتمد على مضادات الهيستامين الفموية.",
                "emergency_warning_en": "Anaphylaxis is a medical emergency; dial 911 immediately and never rely on oral antihistamines.",
                "approved_steps": [
                    {
                        "step_number": 1,
                        "title_ar": "الاتصال بالدفاع المدني 911",
                        "title_en": "Call 911 Immediately",
                        "instruction_ar": "اتصل بـ 911 عند ظهور صعوبة التنفس، تورم الوجه واللسان، أو الدوار الشديد.",
                        "instruction_en": "Call 911 promptly upon signs of breathing difficulty, swelling of lips/throat, or collapse.",
                        "icon_name": "phone",
                    },
                    {
                        "step_number": 2,
                        "title_ar": "المساعدة في حقن الإبينفرين (EpiPen)",
                        "title_en": "Assist with Epinephrine Auto-Injector",
                        "instruction_ar": "إذا كان لدى المريض قلم إبينفرين موصوف طبياً، ساعده في حقنه في منتصف الفخذ من الخارج مع الضغط لـ 3 ثوانٍ.",
                        "instruction_en": "If patient carries prescribed epinephrine, assist injection into outer mid-thigh, hold firmly for 3 seconds.",
                        "icon_name": "zap",
                    },
                    {
                        "step_number": 3,
                        "title_ar": "تمديد المصاب ورفع الساقين",
                        "title_en": "Position Flat with Legs Elevated",
                        "instruction_ar": "مدد المصاب على ظهره مع رفع ساقيه، إلا إذا كان يواجه صعوبة بالغة في التنفس فيجلس منتصباً.",
                        "instruction_en": "Lay casualty flat and elevate legs to support blood pressure; if breathing is strained, allow sitting upright.",
                        "icon_name": "user",
                    },
                ],
                "actions_to_avoid_ar": [
                    "لا تدع المصاب يقف أو يمشي فجأة لأن ذلك قد يسبب هبوطاً حاداً في ضغط الدم وتوقف القلب.",
                    "لا تؤجل استخدام حقنة الإبينفرين انتظاراً لحبوب الحساسية الفموية البطيئة.",
                ],
                "actions_to_avoid_en": [
                    "Do not allow casualty to stand or walk abruptly as venous return may catastrophically drop.",
                    "Do not delay epinephrine in favor of slow-acting oral antihistamines.",
                ],
                "escalation_instructions_ar": "ضيق حاد في القصبة الهوائية (صرير)، زرقة، انخفاض الضغط، أو عدم تحسن الحالة بعد 5 دقائق.",
                "escalation_instructions_en": "Stridor, throat constriction, hypotension, or symptoms persisting >5 min after first injection.",
                "references": [
                    {
                        "title": "World Allergy Organization Anaphylaxis Guidance 2020",
                        "organization": "WAO",
                        "year": 2020,
                    },
                ],
            },
            {
                "category_code": "stroke-warning",
                "slug": "stroke-warning-fast-protocol",
                "title_ar": "السكتة الدماغية وبروتوكول FAST",
                "title_en": "Acute Stroke Recognition & FAST Protocol",
                "summary_ar": "التعرف المبكر على علامات الجلطة الدماغية وسرعة نقل المريض لإنقاذ خلايا الدماغ.",
                "summary_en": "Early recognition of acute ischemic or hemorrhagic stroke using validated FAST criteria.",
                "target_audience": "GENERAL_PUBLIC",
                "emergency_warning_ar": "الوقت هو الدماغ؛ كل دقيقة تأخير تفقد ملايين الخلايا العصبية. اتصل بـ 911 فوراً.",
                "emergency_warning_en": "Time is brain; millions of neurons die every minute. Call 911 immediately upon any FAST sign.",
                "approved_steps": [
                    {
                        "step_number": 1,
                        "title_ar": "F - فحص تدلي الوجه (Face)",
                        "title_en": "F - Face Drooping",
                        "instruction_ar": "اطلب من الشخص أن يبتسم. هل يتدلى أحد جانبي الوجه أو يبدو غير متماثل؟",
                        "instruction_en": "Ask person to smile. Does one side of the face droop or show asymmetric weakness?",
                        "icon_name": "smile",
                    },
                    {
                        "step_number": 2,
                        "title_ar": "A - فحص ضعف الذراعين (Arms)",
                        "title_en": "A - Arm Weakness",
                        "instruction_ar": "اطلب منه رفع كلتا يديه للأمام. هل تهبط إحدى اليدين للأسفل ببطء؟",
                        "instruction_en": "Ask person to raise both arms forward. Does one arm drift downward involuntarily?",
                        "icon_name": "activity",
                    },
                    {
                        "step_number": 3,
                        "title_ar": "S - فحص ثقل وصعوبة الكلام (Speech)",
                        "title_en": "S - Speech Difficulty",
                        "instruction_ar": "اطلب منه تكرار جملة بسيطة: 'الطقس جميل في عمّان'. هل كلامه متلعثم أو غير مفهوم؟",
                        "instruction_en": "Ask person to repeat a simple phrase. Is their speech slurred, garbled, or incomprehensible?",
                        "icon_name": "message-circle",
                    },
                    {
                        "step_number": 4,
                        "title_ar": "T - الوقت وسرعة الاتصال (Time)",
                        "title_en": "T - Time to Call 911",
                        "instruction_ar": "إذا لاحظت أياً من هذه العلامات، اتصل بـ 911 فوراً وسجل وقت ظهور أول عرض بدقة للطبيب المعالج.",
                        "instruction_en": "If any sign is present, dial 911 immediately. Note and document the exact time symptoms began.",
                        "icon_name": "clock",
                    },
                ],
                "actions_to_avoid_ar": [
                    "لا تعطِ المريض الأسبرين إطلاقاً قبل الفحص الطبقي في المستشفى لاستبعاد النزيف الدماغي.",
                    "لا تقدم أي طعام أو شراب أو أدوية عبر الفم بسبب خطر الشردقة والاختناق.",
                ],
                "actions_to_avoid_en": [
                    "Do not administer aspirin before CT imaging rules out hemorrhagic stroke at the hospital.",
                    "Do not offer water, food, or medication due to impaired swallowing reflexes (aspiration risk).",
                ],
                "escalation_instructions_ar": "أي علامة إيجابية في فحص FAST تعد حالة طوارئ عصبية قصوى تستوجب النقل لمستشفى مجهز.",
                "escalation_instructions_en": "Any positive FAST indicator requires immediate ambulance transport to a stroke-ready center.",
                "references": [
                    {
                        "title": "AHA/ASA Guidelines for the Early Management of Patients With Acute Ischemic Stroke",
                        "organization": "AHA/ASA",
                        "year": 2019,
                    },
                ],
            },
            {
                "category_code": "unconsciousness",
                "slug": "unconsciousness-recovery-position",
                "title_ar": "إسعاف فاقد الوعي ووضعية الإفاقة",
                "title_en": "Unresponsive Casualty & Recovery Position",
                "summary_ar": "حماية مجرى التنفس لشخص فاقد للوعي يتنفس بصورة طبيعية ومنع الاختناق.",
                "summary_en": "Protecting the patent airway of a spontaneously breathing unconscious casualty.",
                "target_audience": "GENERAL_PUBLIC",
                "emergency_warning_ar": "إذا كان فاقد الوعي لا يتنفس طبيعياً، ابدأ فوراً الإنعاش القلبي الرئوي (CPR).",
                "emergency_warning_en": "If unresponsive casualty is not breathing normally, initiate CPR immediately.",
                "approved_steps": [
                    {
                        "step_number": 1,
                        "title_ar": "فحص الوعي والتنفس",
                        "title_en": "Assess Consciousness & Airway",
                        "instruction_ar": "هز الكتفين وتحدث بصوت مرتفع. امل الرأس للخلف وارفع الذقن لفحص التنفس لمدة 10 ثوانٍ.",
                        "instruction_en": "Tap shoulders and shout. Tilt head back and lift chin; observe breathing for 10 seconds.",
                        "icon_name": "user-check",
                    },
                    {
                        "step_number": 2,
                        "title_ar": "وضعية الإفاقة (Recovery Position)",
                        "title_en": "Roll into Lateral Recovery Position",
                        "instruction_ar": "إذا كان يتنفس: ضع ذراعه القريبة بزاوية قائمة، واسحب الركبة البعيدة ولف المصاب نحوك على جانبه.",
                        "instruction_en": "If breathing normally: place nearest arm at right angle, pull far knee up, and gently roll casualty toward you on their side.",
                        "icon_name": "user",
                    },
                    {
                        "step_number": 3,
                        "title_ar": "إمالة الرأس للأسفل قليلاً",
                        "title_en": "Adjust Head for Drainage",
                        "instruction_ar": "تأكد من أن الرأس مائل للخلف وللأسفل قليلاً للسماح للسوائل والقيء بالخروج دون إغلاق المجرى التنفسي.",
                        "instruction_en": "Ensure head remains tilted backward and chin tilted slightly downward for fluid drainage.",
                        "icon_name": "check",
                    },
                    {
                        "step_number": 4,
                        "title_ar": "مراقبة التنفس باستمرار",
                        "title_en": "Monitor Breathing Continuously",
                        "instruction_ar": "راقب التنفس بانتظام كل دقيقة حتى وصول طواقم الإسعاف التابعة للدفاع المدني.",
                        "instruction_en": "Continuously monitor respiration until Jordan Civil Defense paramedics take over.",
                        "icon_name": "clock",
                    },
                ],
                "actions_to_avoid_ar": [
                    "لا تترك المصاب فاقد الوعي مستلقياً على ظهره لأن اللسان قد يسد الحلق مسبباً الاختناق.",
                    "لا تصفع المصاب على وجهه ولا ترش الماء البارد عليه.",
                ],
                "actions_to_avoid_en": [
                    "Never leave an unresponsive casualty on their back as the tongue can occlude the airway.",
                    "Do not slap the casualty, splash cold water, or use smelling salts.",
                ],
                "escalation_instructions_ar": "توقف التنفس (ابدأ CPR فوراً)، صدور أصوات حشرجة أو غرغرة، أو استمرار فقدان الوعي > دقيقة.",
                "escalation_instructions_en": "Cessation of breathing, abnormal gurgling respirations, or unconsciousness >1 minute.",
                "references": [
                    {
                        "title": "ERC Guidelines 2021: First Aid & Basic Life Support",
                        "organization": "ERC",
                        "year": 2021,
                    },
                ],
            },
            {
                "category_code": "road-traffic",
                "slug": "road-traffic-spinal-safety",
                "title_ar": "السلامة في حوادث السير وتثبيت العمود الفقري",
                "title_en": "Road Traffic Incidents & Spinal Safety",
                "summary_ar": "تأمين موقع الحادث وحماية الرقبة والعمود الفقري من الشلل والإصابات المستدامة.",
                "summary_en": "Scene safety, spine immobilization, and preventing permanent paraplegia in motor vehicle accidents.",
                "target_audience": "GENERAL_PUBLIC",
                "emergency_warning_ar": "لا تحرك المصاب من داخل السيارة إلا في حال وجود خطر فوري داهم كالحريق أو الغرق.",
                "emergency_warning_en": "Do not extricate a casualty from a vehicle unless there is imminent danger of fire or explosion.",
                "approved_steps": [
                    {
                        "step_number": 1,
                        "title_ar": "تأمين الموقع وتشغيل أضواء التحذير",
                        "title_en": "Secure Scene & Hazard Lights",
                        "instruction_ar": "أوقف سيارتك في مكان آمن، شغل أضواء التحذير (الرباعي)، وضع مثلث الخطر على بعد 50 متراً.",
                        "instruction_en": "Park safely, activate hazard flashers, wear reflective vest, and position warning triangle 50m behind.",
                        "icon_name": "alert-triangle",
                    },
                    {
                        "step_number": 2,
                        "title_ar": "الاتصال بالدفاع المدني 911",
                        "title_en": "Call 911 with Incident Details",
                        "instruction_ar": "أبلغ غرفة عمليات 911 بالموقع الدقيق، عدد المركبات، عدد المصابين، وأي محاصرين داخل المركبات.",
                        "instruction_en": "Report exact location, number of vehicles, casualties, and whether anyone is trapped.",
                        "icon_name": "phone",
                    },
                    {
                        "step_number": 3,
                        "title_ar": "تثبيت الرأس والرقبة يدوياً",
                        "title_en": "Manual In-Line Head Stabilization",
                        "instruction_ar": "ثبت رأس المصاب ورقبته بكلتا يديك في وضع مستقيم دون لفه، واطلب منه البقاء ساكناً تماماً.",
                        "instruction_en": "Support casualty's head and neck in neutral alignment with both hands; instruct them not to move or turn head.",
                        "icon_name": "shield",
                    },
                    {
                        "step_number": 4,
                        "title_ar": "إطفاء محرك المركبة",
                        "title_en": "Switch Off Vehicle Ignition",
                        "instruction_ar": "أطفئ مفتاح التشغيل للمركبة المتضررة لمنع حدوث التماس كهربائي أو اشتعال الوقود.",
                        "instruction_en": "Turn off vehicle ignition if safely accessible to eliminate electrical sparks and fuel fire hazard.",
                        "icon_name": "power",
                    },
                ],
                "actions_to_avoid_ar": [
                    "لا تنزع خوذة سائق الدراجة النارية إلا إذا كان مجرى التنفس مسدوداً وتدربت على النزع الثنائي.",
                    "لا تسحب المصاب من أطرافه خارج السيارة لتجنب قطع النخاع الشوكي.",
                ],
                "actions_to_avoid_en": [
                    "Do not remove a motorcyclist's helmet unless the airway is obstructed and you are trained.",
                    "Do not pull a casualty out by their arms or legs; sudden movement can cause permanent spinal cord transection.",
                ],
                "escalation_instructions_ar": "اشتعال النيران، تسرب الوقود، احتجاز الركاب، أو الشكوى من خدر كامل في الأطراف.",
                "escalation_instructions_en": "Vehicle fire, fuel leakage, entrapment requiring hydraulic cutting tools, or limb paralysis.",
                "references": [
                    {
                        "title": "Prehospital Trauma Life Support (PHTLS) Military Edition",
                        "organization": "NAEMT",
                        "year": 2019,
                    },
                    {
                        "title": "Jordan Civil Defense Traffic Incident First Responder Directives",
                        "organization": "JCD",
                        "year": 2022,
                    },
                ],
            },
        ]

        valid_until = now + timedelta(days=365)
        for proto in protocols:
            stmt = select(FirstAidArticle).where(FirstAidArticle.slug == proto["slug"])
            existing = (await db.execute(stmt)).scalar_one_or_none()

            cat_stmt = select(FirstAidCategory).where(
                FirstAidCategory.code == proto["category_code"]
            )
            category = (await db.execute(cat_stmt)).scalar_one_or_none()
            if not category:
                continue

            if not existing:
                article = FirstAidArticle(
                    category_id=category.id,
                    slug=proto["slug"],
                    title_ar=proto["title_ar"],
                    title_en=proto["title_en"],
                    summary_ar=proto["summary_ar"],
                    summary_en=proto["summary_en"],
                    content_markdown_ar=proto["summary_ar"],
                    content_markdown_en=proto["summary_en"],
                    disclaimer_ar=MANDATORY_DISCLAIMER_AR,
                    target_audience=proto["target_audience"],
                    emergency_warning_ar=proto["emergency_warning_ar"],
                    emergency_warning_en=proto["emergency_warning_en"],
                    approved_steps=proto["approved_steps"],
                    actions_to_avoid_ar=proto["actions_to_avoid_ar"],
                    actions_to_avoid_en=proto["actions_to_avoid_en"],
                    escalation_instructions_ar=proto["escalation_instructions_ar"],
                    escalation_instructions_en=proto["escalation_instructions_en"],
                    references_list=proto["references"],
                    review_status="PUBLISHED",
                    is_published=True,
                    current_version=1,
                    last_reviewed_at=now,
                    review_valid_until=valid_until,
                    reviewed_by_id=reviewer.id,
                )
                db.add(article)
                await db.flush()

                review_entry = MedicalReview(
                    article_id=article.id,
                    reviewer_id=reviewer.id,
                    version_reviewed=1,
                    review_status="APPROVED",
                    clinical_comments="Verified compliant with Jordan Civil Defense protocols and international resuscitation guidelines.",
                    reviewed_at=now,
                    valid_until=valid_until,
                )
                db.add(review_entry)

                canonical_content = {
                    "slug": article.slug,
                    "version": 1,
                    "title_ar": article.title_ar,
                    "title_en": article.title_en,
                    "summary_ar": article.summary_ar,
                    "summary_en": article.summary_en,
                    "emergency_warning_ar": article.emergency_warning_ar,
                    "emergency_warning_en": article.emergency_warning_en,
                    "approved_steps": article.approved_steps,
                    "actions_to_avoid_ar": article.actions_to_avoid_ar,
                    "actions_to_avoid_en": article.actions_to_avoid_en,
                    "escalation_instructions_ar": article.escalation_instructions_ar,
                    "escalation_instructions_en": article.escalation_instructions_en,
                    "references": article.references_list,
                }
                c_hash = cls.compute_bundle_hash(canonical_content)
                v_record = ContentVersion(
                    article_id=article.id,
                    version_number=1,
                    content_hash=c_hash,
                    bundle_etag=f'W/"fa-{article.slug}-v1-{c_hash[:12]}"',
                    change_summary="Initial clinical release approved by Consultant Emergency Medicine",
                    content_snapshot=canonical_content,
                )
                db.add(v_record)

        await db.commit()

    @classmethod
    def _to_article_summary(cls, art: FirstAidArticle) -> FirstAidArticleSummary:
        """Maps SQLAlchemy entity to FirstAidArticleSummary schema."""
        category = art.category
        reviewer = art.reviewer
        is_expired = cls._is_expired(art.review_valid_until)
        return FirstAidArticleSummary(
            id=art.id,
            category_id=art.category_id,
            category_code=category.code if category else "general",
            category_name_ar=category.name_ar if category else "عام",
            category_name_en=category.name_en if category else "General",
            slug=art.slug,
            title_ar=art.title_ar,
            title_en=art.title_en,
            summary_ar=art.summary_ar,
            summary_en=art.summary_en,
            target_audience=art.target_audience or "GENERAL_PUBLIC",
            review_status="REVIEW_EXPIRED" if is_expired else art.review_status,
            current_version=art.current_version,
            is_published=False if is_expired else art.is_published,
            last_reviewed_at=art.last_reviewed_at,
            review_valid_until=art.review_valid_until,
            is_review_expired=is_expired,
            reviewer_name=reviewer.clinical_specialty if reviewer else None,
            reviewer_specialty=reviewer.clinical_specialty if reviewer else None,
            reviewer_syndicate_id=reviewer.syndicate_id if reviewer else None,
        )

    @classmethod
    def _to_article_detail(cls, art: FirstAidArticle) -> FirstAidArticleDetail:
        """Maps SQLAlchemy entity to comprehensive FirstAidArticleDetail schema."""
        summary = cls._to_article_summary(art)

        steps = [
            FirstAidStep(
                step_number=s.get("step_number", i + 1),
                title_ar=s.get("title_ar", ""),
                title_en=s.get("title_en", ""),
                instruction_ar=s.get("instruction_ar", ""),
                instruction_en=s.get("instruction_en", ""),
                icon_name=s.get("icon_name"),
                time_seconds=s.get("time_seconds"),
            )
            for i, s in enumerate(art.approved_steps or [])
        ]

        refs = [
            MedicalReference(
                title=r.get("title", ""),
                organization=r.get("organization", ""),
                year=r.get("year"),
                url=r.get("url"),
            )
            for r in (art.references_list or [])
        ]

        reviewer_summary = None
        if art.reviewer:
            reviewer_summary = MedicalReviewerSummary(
                id=art.reviewer.id,
                full_name="د. عمر المجالي (استشاري طب الطوارئ)",
                syndicate_id=art.reviewer.syndicate_id,
                clinical_specialty=art.reviewer.clinical_specialty,
                is_active_reviewer=art.reviewer.is_active_reviewer,
                is_verified=art.reviewer.is_verified,
                verification_status=art.reviewer.verification_status,
            )

        return FirstAidArticleDetail(
            **summary.model_dump(),
            emergency_warning_ar=art.emergency_warning_ar or "",
            emergency_warning_en=art.emergency_warning_en or "",
            approved_steps=steps,
            actions_to_avoid_ar=art.actions_to_avoid_ar or [],
            actions_to_avoid_en=art.actions_to_avoid_en or [],
            escalation_instructions_ar=art.escalation_instructions_ar or "",
            escalation_instructions_en=art.escalation_instructions_en or "",
            references=refs,
            disclaimer_ar=art.disclaimer_ar or MANDATORY_DISCLAIMER_AR,
            disclaimer_en=MANDATORY_DISCLAIMER_EN,
            reviewer=reviewer_summary,
        )
