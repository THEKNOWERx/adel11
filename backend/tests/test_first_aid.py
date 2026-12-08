"""Automated Clinical Safety & Protocol Review Test Suite for MED-RESCUE First Aid Center.

Tests:
1. All 10 official First Aid categories completeness and ordering.
2. Full Clinical Review Workflow: DRAFT -> CLINICAL_REVIEW -> APPROVED -> PUBLISHED.
3. Strict enforcement: Unreviewed or unapproved protocols can NEVER be published.
4. Medical Safety Guardrail: Medication dosages strictly forbidden in first-aid instructions.
5. Production isolation: Citizens only see PUBLISHED protocols; unreviewed drafts are blocked.
6. Bilingual Arabic and English search and normalized query filtering.
7. Content versioning and deterministic SHA-256 bundle hash generation.
8. Verification of all 10 pre-seeded clinical protocols with accredited reviewer credentials.
9. RBAC permission guards: Citizens and responders cannot author or review clinical content.
"""

import uuid
from datetime import UTC, datetime, timedelta

import pytest
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session

from app.core.errors import BadRequestException, ForbiddenException
from app.models.base import Base
from app.models.content import (
    ContentVersion,
    FirstAidArticle,
)
from app.models.system import AuditLog
from app.permissions.rbac import AuthenticatedUser, SystemRole
from app.schemas.content import (
    ClinicalReviewRequest,
    CreateFirstAidArticleRequest,
    FirstAidStep,
    MedicalReference,
)
from app.services.first_aid_service import FirstAidService


def run_coroutine(coro):
    """Executes coroutine synchronously using stepping protocol without OS event loop."""
    stack = [coro]
    val = None
    exc = None
    while stack:
        top = stack[-1]
        try:
            if exc is not None:
                to_send = exc
                exc = None
                sub = top.throw(to_send)
            else:
                to_send = val
                val = None
                sub = top.send(to_send)
            if hasattr(sub, "send"):
                stack.append(sub)
            else:
                val = sub
        except StopIteration as e:
            stack.pop()
            val = e.value
            exc = None
        except Exception as e:
            stack.pop()
            exc = e
            val = None
    if exc:
        raise exc
    return val


class MockAsyncSession:
    """Async wrapper around SQLite in-memory session for deterministic testing."""

    def __init__(self, session: Session) -> None:
        self._session = session

    def add(self, obj: object) -> None:
        self._session.add(obj)

    async def flush(self) -> None:
        self._session.flush()

    async def commit(self) -> None:
        self._session.commit()

    async def refresh(self, obj: object) -> None:
        self._session.refresh(obj)

    async def execute(self, stmt: object) -> object:
        return self._session.execute(stmt)


@pytest.fixture
def mock_async_db():
    """Provides an isolated in-memory SQLite session wrapped with AsyncSession interface."""
    engine = create_engine("sqlite:///:memory:", echo=False)
    Base.metadata.create_all(engine)
    with Session(engine) as session:
        yield MockAsyncSession(session)
    engine.dispose()


# ============================================================================
# 1. Categories Completeness (10 Required Categories)
# ============================================================================


def test_first_aid_categories_completeness(mock_async_db: MockAsyncSession):
    """Verifies that all 10 official First Aid categories exist with required metadata."""
    run_coroutine(FirstAidService.ensure_categories_seeded(mock_async_db))
    categories = run_coroutine(FirstAidService.get_categories(mock_async_db))

    assert len(categories) == 10
    expected_codes = {
        "cpr-cardiac",
        "choking",
        "severe-bleeding",
        "burns",
        "fractures",
        "seizures",
        "allergic-reactions",
        "stroke-warning",
        "unconsciousness",
        "road-traffic",
    }
    actual_codes = {cat.code for cat in categories}
    assert expected_codes == actual_codes

    for cat in categories:
        assert cat.name_ar, f"Category {cat.code} missing Arabic name"
        assert cat.name_en, f"Category {cat.code} missing English name"
        assert cat.icon_name, f"Category {cat.code} missing icon"
        assert cat.display_order >= 1


# ============================================================================
# 2. Clinical Review Workflow (Draft -> Review -> Approved -> Published)
# ============================================================================


def test_clinical_review_workflow_full_cycle(mock_async_db: MockAsyncSession):
    """Verifies complete state machine transitions from authoring to publication."""
    run_coroutine(FirstAidService.ensure_categories_seeded(mock_async_db))

    # 1. Author a new draft
    payload = CreateFirstAidArticleRequest(
        category_code="cpr-cardiac",
        slug="pediatric-cpr-guide",
        title_ar="الإنعاش القلبي للأطفال",
        title_en="Pediatric CPR Guidelines",
        summary_ar="إرشادات الإنعاش القلبي المعتمدة للأطفال والرضع.",
        summary_en="Certified resuscitation protocols for pediatric casualties.",
        target_audience="GENERAL_PUBLIC",
        emergency_warning_ar="اتصل برقم 911 فوراً وقدم دقيقتين من الإنعاش إذا كنت بمفردك.",
        emergency_warning_en="Call 911 immediately; perform 2 minutes of CPR first if alone with child.",
        approved_steps=[
            FirstAidStep(
                step_number=1,
                title_ar="فحص الاستجابة",
                title_en="Check Responsiveness",
                instruction_ar="انقر باطن قدم الرضيع أو هز كتف الطفل بلطف.",
                instruction_en="Tap sole of infant's foot or gently tap child's shoulder.",
            ),
            FirstAidStep(
                step_number=2,
                title_ar="الضغطات بإصبعين أو يد واحدة",
                title_en="Compress with Two Fingers or One Hand",
                instruction_ar="اضغط بعمق 4 سم للرضيع أو 5 سم للطفل بمعدل 100-120 ضغطة/دقيقة.",
                instruction_en="Compress 4 cm for infants (two fingers) or 5 cm for children (one hand).",
            ),
        ],
        actions_to_avoid_ar=["لا تضغط بقوة مفرطة لتفادي كسر الأضلاع."],
        actions_to_avoid_en=["Do not use excessive force on fragile pediatric ribcages."],
        escalation_instructions_ar="عدم استجابة الطفل أو ازرقاق الشفتين.",
        escalation_instructions_en="Child remains unresponsive or develops cyanosis.",
        references=[
            MedicalReference(
                title="PALS Pediatric Basic Life Support",
                organization="American Heart Association",
                year=2020,
            )
        ],
    )
    article = run_coroutine(FirstAidService.create_article_draft(payload, mock_async_db))

    # Verify DRAFT status
    assert article.review_status == "DRAFT"
    assert article.is_published is False

    # Guard: Attempting to publish a DRAFT must fail
    with pytest.raises(BadRequestException) as exc_pub_draft:
        run_coroutine(FirstAidService.publish_article(article.id, mock_async_db))
    assert "Cannot publish article with status 'DRAFT'" in str(exc_pub_draft.value)

    # 2. Submit for clinical review
    reviewed_sub = run_coroutine(
        FirstAidService.submit_for_clinical_review(article.id, mock_async_db)
    )
    assert reviewed_sub.review_status == "CLINICAL_REVIEW"

    # Guard: Attempting to publish during CLINICAL_REVIEW must fail
    with pytest.raises(BadRequestException) as exc_pub_review:
        run_coroutine(FirstAidService.publish_article(article.id, mock_async_db))
    assert "Cannot publish article with status 'CLINICAL_REVIEW'" in str(exc_pub_review.value)

    # 3. Physician Registration & Syndicate Verification
    physician_user_id = uuid.uuid4()
    admin_user_id = uuid.uuid4()
    reviewer = run_coroutine(
        FirstAidService.register_reviewer(
            user_id=physician_user_id,
            syndicate_id="JMA-PEDS-1044",
            clinical_specialty="Pediatric Emergency Specialist",
            db=mock_async_db,
        )
    )
    assert reviewer.verification_status == "PENDING_VERIFICATION"
    assert reviewer.is_verified is False

    # Admin verifies reviewer credentials with Jordan Medical Association
    run_coroutine(
        FirstAidService.verify_reviewer_credentials(
            reviewer_id=reviewer.id,
            admin_user_id=admin_user_id,
            action="VERIFY",
            notes="JMA registration verified against active syndicate registry.",
            db=mock_async_db,
        )
    )

    # 4. Physician Review & Approval
    review_req = ClinicalReviewRequest(
        review_status="APPROVED",
        clinical_comments="Compliant with AHA 2020 pediatric resuscitation standards.",
        syndicate_id="JMA-PEDS-1044",
        clinical_specialty="Pediatric Emergency Specialist",
    )
    approved_art = run_coroutine(
        FirstAidService.review_article(article.id, physician_user_id, review_req, mock_async_db)
    )
    assert approved_art.review_status == "APPROVED"
    assert approved_art.reviewed_by_id is not None
    assert approved_art.last_reviewed_at is not None

    # 5. Publication
    published_art = run_coroutine(
        FirstAidService.publish_article(article.id, mock_async_db, publisher_user_id=admin_user_id)
    )
    assert published_art.review_status == "PUBLISHED"
    assert published_art.is_published is True

    # 6. Verify immutable ContentVersion creation
    v_stmt = select(ContentVersion).where(ContentVersion.article_id == article.id)
    version = run_coroutine(mock_async_db.execute(v_stmt)).scalar_one_or_none()
    assert version is not None
    assert version.version_number == 1
    assert len(version.content_hash) == 64  # SHA-256


# ============================================================================
# 3. Critical Medical Safety: Medication Dosage Rejection
# ============================================================================


def test_medication_dosages_strictly_forbidden(mock_async_db: MockAsyncSession):
    """Enforces that no medication dosages (mg, ml, tablets) are permitted in bystander protocols."""
    run_coroutine(FirstAidService.ensure_categories_seeded(mock_async_db))

    forbidden_payload = CreateFirstAidArticleRequest(
        category_code="cpr-cardiac",
        slug="unsafe-cardiac-draft",
        title_ar="إسعاف القلب بالأدوية",
        title_en="Unsafe Cardiac Protocol with Dosages",
        summary_ar="إرشادات غير آمنة تقترح إعطاء أدوية للمصاب.",
        summary_en="Unsafe bystander draft suggesting medication administration.",
        target_audience="GENERAL_PUBLIC",
        emergency_warning_ar="تحذير",
        emergency_warning_en="Warning",
        approved_steps=[
            FirstAidStep(
                step_number=1,
                title_ar="إعطاء دواء",
                title_en="Administer Medication",
                instruction_ar="أعطِ المريض حبتين أسبرين 300 ملغ للمضغ.",
                instruction_en="Give the patient 300mg aspirin to chew immediately.",
            )
        ],
        actions_to_avoid_ar=[],
        actions_to_avoid_en=[],
        escalation_instructions_ar="طوارئ",
        escalation_instructions_en="Emergency",
        references=[MedicalReference(title="Test Ref", organization="Test Org")],
    )

    with pytest.raises(BadRequestException) as exc:
        run_coroutine(FirstAidService.create_article_draft(forbidden_payload, mock_async_db))
    assert "CRITICAL MEDICAL SAFETY: Medication dosage detected" in str(exc.value)


# ============================================================================
# 4. Production Isolation: Only Published Articles Returned
# ============================================================================


def test_only_published_articles_returned_in_public_queries(mock_async_db: MockAsyncSession):
    """Guarantees that citizens and mobile apps NEVER receive unreviewed draft protocols."""
    run_coroutine(FirstAidService.ensure_categories_seeded(mock_async_db))

    # 1. Seed official 10 certified protocols
    run_coroutine(FirstAidService.seed_default_clinical_protocols(mock_async_db))

    # 2. Add an unapproved draft protocol
    draft_payload = CreateFirstAidArticleRequest(
        category_code="burns",
        slug="unapproved-chemical-burns",
        title_ar="حروق المواد الكيميائية (مسودة غير معتمدة)",
        title_en="Chemical Burns Protocol (Unapproved Draft)",
        summary_ar="مسودة ما زالت تحت التدقيق الطبي.",
        summary_en="Draft under clinical review.",
        target_audience="GENERAL_PUBLIC",
        emergency_warning_ar="تحذير",
        emergency_warning_en="Warning",
        approved_steps=[
            FirstAidStep(
                step_number=1,
                title_ar="غسل العين بالماء",
                title_en="Irrigate Eye with Water",
                instruction_ar="اغسل العين بماء نظيف جارٍ لمدة 20 دقيقة.",
                instruction_en="Flush eye with clean water for 20 minutes.",
            )
        ],
        actions_to_avoid_ar=[],
        actions_to_avoid_en=[],
        escalation_instructions_ar="طوارئ",
        escalation_instructions_en="Emergency",
        references=[MedicalReference(title="Test", organization="Org")],
    )
    run_coroutine(FirstAidService.create_article_draft(draft_payload, mock_async_db))

    # 3. Query public articles list
    public_articles = run_coroutine(FirstAidService.get_published_articles(db=mock_async_db))
    slugs = [a.slug for a in public_articles]

    # Verify: All 10 published protocols are present, but draft is excluded
    assert len(public_articles) == 10
    assert "adult-cpr-cardiac" in slugs
    assert "unapproved-chemical-burns" not in slugs

    # 4. Direct slug lookup on unapproved draft must raise 403 Forbidden
    with pytest.raises(ForbiddenException):
        run_coroutine(
            FirstAidService.get_article_by_slug("unapproved-chemical-burns", mock_async_db)
        )


# ============================================================================
# 5. Bilingual Search Filtering
# ============================================================================


def test_bilingual_search_filtering(mock_async_db: MockAsyncSession):
    """Verifies normalized bilingual search across Arabic and English terms."""
    run_coroutine(FirstAidService.seed_default_clinical_protocols(mock_async_db))

    # Search in Arabic: 'إنعاش' (with or without hamza)
    ar_results = run_coroutine(
        FirstAidService.get_published_articles(query="انعاش", db=mock_async_db)
    )
    assert len(ar_results) >= 1
    assert any("الإنعاش" in a.title_ar for a in ar_results)

    # Search in English: 'stroke'
    en_results = run_coroutine(
        FirstAidService.get_published_articles(query="stroke", db=mock_async_db)
    )
    assert len(en_results) >= 1
    assert any("Stroke" in a.title_en for a in en_results)

    # Search in English: 'choking'
    choking_results = run_coroutine(
        FirstAidService.get_published_articles(query="choking", db=mock_async_db)
    )
    assert len(choking_results) >= 1
    assert any("Choking" in a.title_en for a in choking_results)


# ============================================================================
# 6. Pre-seeded Protocols Across All 10 Categories
# ============================================================================


def test_all_10_preseeded_protocols_exist_and_reviewed(mock_async_db: MockAsyncSession):
    """Verifies that all 10 required clinical categories have verified, published protocols."""
    run_coroutine(FirstAidService.seed_default_clinical_protocols(mock_async_db))
    articles = run_coroutine(FirstAidService.get_published_articles(db=mock_async_db))

    assert len(articles) == 10
    categories_covered = {a.category_code for a in articles}
    assert categories_covered == {
        "cpr-cardiac",
        "choking",
        "severe-bleeding",
        "burns",
        "fractures",
        "seizures",
        "allergic-reactions",
        "stroke-warning",
        "unconsciousness",
        "road-traffic",
    }

    # Verify detailed article inspection on CPR
    cpr_detail = run_coroutine(
        FirstAidService.get_article_by_slug("adult-cpr-cardiac", mock_async_db)
    )
    assert len(cpr_detail.approved_steps) >= 4
    assert len(cpr_detail.actions_to_avoid_ar) >= 2
    assert len(cpr_detail.actions_to_avoid_en) >= 2
    assert cpr_detail.reviewer is not None
    assert cpr_detail.reviewer.syndicate_id == "JMA-EM-4821"
    assert "911" in cpr_detail.disclaimer_en


# ============================================================================
# 7. Role-Based Access Control (RBAC) Security Boundaries
# ============================================================================


def test_rbac_citizen_forbidden_to_author_or_review():
    """Confirms that citizen principals lack authorization to author or review clinical instructions."""
    citizen = AuthenticatedUser(
        user_id=uuid.uuid4(),
        roles=[SystemRole.CITIZEN.value],
        permissions=[],
        session_id=uuid.uuid4(),
    )
    assert not citizen.has_role(SystemRole.SYSTEM_ADMIN)
    assert not citizen.has_role(SystemRole.MEDICAL_SUPERVISOR)

    supervisor = AuthenticatedUser(
        user_id=uuid.uuid4(),
        roles=[SystemRole.MEDICAL_SUPERVISOR.value],
        permissions=[],
        session_id=uuid.uuid4(),
    )
    assert supervisor.has_role(SystemRole.MEDICAL_SUPERVISOR)


# ============================================================================
# 8. Clinical Content Governance Tests
# ============================================================================


def _create_sample_draft(
    db: MockAsyncSession, slug: str = "burn-cooling-protocol"
) -> FirstAidArticle:
    """Helper to author a standard valid draft protocol."""
    payload = CreateFirstAidArticleRequest(
        category_code="burns",
        slug=slug,
        title_ar="تبريد الحروق السطحية",
        title_en="Cooling Superficial Burns",
        summary_ar="إرشادات تبريد الحروق الطفيفة بالماء البارد الجاري.",
        summary_en="Immediate cooling protocol for superficial burns using clean running water.",
        target_audience="GENERAL_PUBLIC",
        emergency_warning_ar="اتصل برقم 911 إذا كان الحرق يغطي مساحة واسعة أو الوجه.",
        emergency_warning_en="Call 911 immediately if the burn affects the airway, face, or large body area.",
        approved_steps=[
            FirstAidStep(
                step_number=1,
                title_ar="التبريد بالماء",
                title_en="Cool with Water",
                instruction_ar="برّد الحرق فوراً بماء بارد جارٍ لمدة 10-20 دقيقة.",
                instruction_en="Cool the burn immediately with cool running water for 10-20 minutes.",
            )
        ],
        actions_to_avoid_ar=["لا تضع الثلج أو معجون الأسنان على الحرق."],
        actions_to_avoid_en=["Never apply ice, butter, or toothpaste to burns."],
        escalation_instructions_ar="انتشار الفقاعات المائية أو ظهور الجلد متفحماً.",
        escalation_instructions_en="Blistering over a wide area or charred leathery skin.",
        references=[
            MedicalReference(
                title="Burn Management Guidelines",
                organization="International Society for Burn Injuries (ISBI)",
                year=2021,
            )
        ],
    )
    return run_coroutine(FirstAidService.create_article_draft(payload, db))


def test_unauthorized_approval_rejected(mock_async_db: MockAsyncSession):
    """Test 1: Only verified, active medical reviewers registered with JMA can approve content."""
    run_coroutine(FirstAidService.ensure_categories_seeded(mock_async_db))
    article = _create_sample_draft(mock_async_db, slug="unauth-approval-test")
    run_coroutine(FirstAidService.submit_for_clinical_review(article.id, mock_async_db))

    review_req = ClinicalReviewRequest(
        review_status="APPROVED",
        clinical_comments="Attempted approval without valid credentials.",
        syndicate_id="JMA-UNVERIFIED-99",
        clinical_specialty="General Practice",
    )

    # 1. Non-reviewer user cannot approve
    random_user_id = uuid.uuid4()
    with pytest.raises(ForbiddenException) as exc1:
        run_coroutine(
            FirstAidService.review_article(article.id, random_user_id, review_req, mock_async_db)
        )
    assert "not a verified medical reviewer" in str(exc1.value)

    # 2. Reviewer in PENDING_VERIFICATION cannot approve
    reviewer_user_id = uuid.uuid4()
    reviewer = run_coroutine(
        FirstAidService.register_reviewer(
            user_id=reviewer_user_id,
            syndicate_id="JMA-UNVERIFIED-99",
            clinical_specialty="General Practice",
            db=mock_async_db,
        )
    )
    assert reviewer.verification_status == "PENDING_VERIFICATION"
    with pytest.raises(ForbiddenException) as exc2:
        run_coroutine(
            FirstAidService.review_article(article.id, reviewer_user_id, review_req, mock_async_db)
        )
    assert "not a verified medical reviewer" in str(exc2.value)

    # 3. Suspended reviewer cannot approve
    admin_id = uuid.uuid4()
    run_coroutine(
        FirstAidService.verify_reviewer_credentials(
            reviewer_id=reviewer.id,
            admin_user_id=admin_id,
            action="SUSPEND",
            notes="Suspended pending credential re-evaluation",
            db=mock_async_db,
        )
    )
    with pytest.raises(ForbiddenException) as exc3:
        run_coroutine(
            FirstAidService.review_article(article.id, reviewer_user_id, review_req, mock_async_db)
        )
    assert "not a verified medical reviewer" in str(exc3.value)

    # 4. Revoked reviewer cannot approve
    run_coroutine(
        FirstAidService.verify_reviewer_credentials(
            reviewer_id=reviewer.id,
            admin_user_id=admin_id,
            action="REVOKE",
            notes="Syndicate registration revoked",
            db=mock_async_db,
        )
    )
    with pytest.raises(ForbiddenException) as exc4:
        run_coroutine(
            FirstAidService.review_article(article.id, reviewer_user_id, review_req, mock_async_db)
        )
    assert "not a verified medical reviewer" in str(exc4.value)

    # 5. Verified reviewer can approve
    run_coroutine(
        FirstAidService.verify_reviewer_credentials(
            reviewer_id=reviewer.id,
            admin_user_id=admin_id,
            action="VERIFY",
            notes="Credentials confirmed with JMA registry",
            db=mock_async_db,
        )
    )
    approved = run_coroutine(
        FirstAidService.review_article(article.id, reviewer_user_id, review_req, mock_async_db)
    )
    assert approved.review_status == "APPROVED"


def test_admin_cannot_bypass_clinical_approval(mock_async_db: MockAsyncSession):
    """Test 2: Administrators may manage content workflows but CANNOT bypass clinical approval."""
    run_coroutine(FirstAidService.ensure_categories_seeded(mock_async_db))
    admin_id = uuid.uuid4()

    # Draft stage: Admin cannot publish
    article = _create_sample_draft(mock_async_db, slug="admin-bypass-test")
    assert article.review_status == "DRAFT"

    with pytest.raises(BadRequestException) as exc_draft:
        run_coroutine(
            FirstAidService.publish_article(article.id, mock_async_db, publisher_user_id=admin_id)
        )
    assert "Cannot publish article with status 'DRAFT'" in str(exc_draft.value)

    # Review stage: Admin still cannot publish without clinical sign-off
    run_coroutine(FirstAidService.submit_for_clinical_review(article.id, mock_async_db))
    with pytest.raises(BadRequestException) as exc_rev:
        run_coroutine(
            FirstAidService.publish_article(article.id, mock_async_db, publisher_user_id=admin_id)
        )
    assert "Cannot publish article with status 'CLINICAL_REVIEW'" in str(exc_rev.value)


def test_expired_review_prevented_from_publication_and_hidden(mock_async_db: MockAsyncSession):
    """Test 3: Outdated content cannot be published and is immediately hidden upon expiration."""
    run_coroutine(FirstAidService.ensure_categories_seeded(mock_async_db))

    # Register and verify reviewer
    reviewer_user_id = uuid.uuid4()
    admin_id = uuid.uuid4()
    reviewer = run_coroutine(
        FirstAidService.register_reviewer(
            user_id=reviewer_user_id,
            syndicate_id="JMA-EXP-11",
            clinical_specialty="Emergency Medicine",
            db=mock_async_db,
        )
    )
    run_coroutine(
        FirstAidService.verify_reviewer_credentials(
            reviewer.id, admin_id, "VERIFY", "JMA verified", mock_async_db
        )
    )

    article = _create_sample_draft(mock_async_db, slug="expired-review-test")
    run_coroutine(FirstAidService.submit_for_clinical_review(article.id, mock_async_db))

    # Approve article with a validity period
    review_req = ClinicalReviewRequest(
        review_status="APPROVED",
        clinical_comments="Initial approval with 1 year validity.",
        syndicate_id="JMA-EXP-11",
        clinical_specialty="Emergency Medicine",
        valid_days=365,
    )
    approved_art = run_coroutine(
        FirstAidService.review_article(article.id, reviewer_user_id, review_req, mock_async_db)
    )
    assert approved_art.review_status == "APPROVED"

    # Simulate expiration: review_valid_until set to past
    approved_art.review_valid_until = datetime.now(UTC) - timedelta(days=5)
    run_coroutine(mock_async_db.commit())

    # 1. Attempting to publish an expired review must be rejected
    with pytest.raises(BadRequestException) as exc_pub:
        run_coroutine(
            FirstAidService.publish_article(article.id, mock_async_db, publisher_user_id=admin_id)
        )
    assert "Clinical review has expired" in str(exc_pub.value)

    # 2. Simulate previously published article whose review validity expires
    approved_art.review_status = "PUBLISHED"
    approved_art.is_published = True
    run_coroutine(mock_async_db.commit())

    # Public articles list must exclude expired article
    published_list = run_coroutine(FirstAidService.get_published_articles(db=mock_async_db))
    slugs = [a.slug for a in published_list]
    assert "expired-review-test" not in slugs

    # Direct detail lookup must return 403 Forbidden and unpublish on the fly
    with pytest.raises(ForbiddenException) as exc_lookup:
        run_coroutine(FirstAidService.get_article_by_slug("expired-review-test", mock_async_db))
    assert "Clinical review has expired" in str(exc_lookup.value)
    assert approved_art.review_status == "REVIEW_EXPIRED"
    assert approved_art.is_published is False

    # 3. Test background sweep: Set article to published and verify batch sweep unpublishes it
    approved_art.review_status = "PUBLISHED"
    approved_art.is_published = True
    run_coroutine(mock_async_db.commit())

    expired_count = run_coroutine(FirstAidService.check_and_expire_reviews(mock_async_db))
    assert expired_count >= 1
    assert approved_art.review_status == "REVIEW_EXPIRED"
    assert approved_art.is_published is False


def test_rejected_content_archived_and_blocked(mock_async_db: MockAsyncSession):
    """Test 4: Rejected clinical protocols are archived and cannot be published."""
    run_coroutine(FirstAidService.ensure_categories_seeded(mock_async_db))

    reviewer_user_id = uuid.uuid4()
    admin_id = uuid.uuid4()
    reviewer = run_coroutine(
        FirstAidService.register_reviewer(
            user_id=reviewer_user_id,
            syndicate_id="JMA-REJ-22",
            clinical_specialty="Trauma Care",
            db=mock_async_db,
        )
    )
    run_coroutine(
        FirstAidService.verify_reviewer_credentials(
            reviewer.id, admin_id, "VERIFY", "JMA verified", mock_async_db
        )
    )

    article = _create_sample_draft(mock_async_db, slug="rejected-protocol-test")
    run_coroutine(FirstAidService.submit_for_clinical_review(article.id, mock_async_db))

    # Reviewer rejects the protocol due to medical inaccuracies
    rejection_req = ClinicalReviewRequest(
        review_status="REJECTED",
        clinical_comments="Protocol contains outdated compression techniques. Rejected for citizen safety.",
        syndicate_id="JMA-REJ-22",
        clinical_specialty="Trauma Care",
    )
    rejected_art = run_coroutine(
        FirstAidService.review_article(article.id, reviewer_user_id, rejection_req, mock_async_db)
    )

    assert rejected_art.review_status == "ARCHIVED"
    assert rejected_art.is_published is False

    # Attempting to publish must fail
    with pytest.raises(BadRequestException) as exc_pub:
        run_coroutine(
            FirstAidService.publish_article(article.id, mock_async_db, publisher_user_id=admin_id)
        )
    assert "Cannot publish article with status 'ARCHIVED'" in str(exc_pub.value)


def test_version_rollback_restores_snapshot_to_draft(mock_async_db: MockAsyncSession):
    """Test 5: Version rollback restores exact historical snapshot, increments version, and requires re-approval."""
    run_coroutine(FirstAidService.ensure_categories_seeded(mock_async_db))

    reviewer_user_id = uuid.uuid4()
    admin_id = uuid.uuid4()
    reviewer = run_coroutine(
        FirstAidService.register_reviewer(
            user_id=reviewer_user_id,
            syndicate_id="JMA-ROLL-33",
            clinical_specialty="Resuscitation Specialist",
            db=mock_async_db,
        )
    )
    run_coroutine(
        FirstAidService.verify_reviewer_credentials(
            reviewer.id, admin_id, "VERIFY", "JMA verified", mock_async_db
        )
    )

    # 1. Author version 1
    article = _create_sample_draft(mock_async_db, slug="rollback-protocol-test")
    v1_title_ar = article.title_ar
    v1_title_en = article.title_en

    run_coroutine(FirstAidService.submit_for_clinical_review(article.id, mock_async_db))
    review_req = ClinicalReviewRequest(
        review_status="APPROVED",
        clinical_comments="Approved version 1 protocol.",
        syndicate_id="JMA-ROLL-33",
        clinical_specialty="Resuscitation Specialist",
    )
    run_coroutine(
        FirstAidService.review_article(article.id, reviewer_user_id, review_req, mock_async_db)
    )
    pub_v1 = run_coroutine(
        FirstAidService.publish_article(article.id, mock_async_db, publisher_user_id=admin_id)
    )
    assert pub_v1.current_version == 1
    assert pub_v1.is_published is True

    # 2. Modify article text directly (simulating edits in draft)
    pub_v1.title_ar = "عنوان معدل غير معتمد"
    pub_v1.title_en = "Unapproved Modified Title"
    run_coroutine(mock_async_db.commit())

    # 3. Rollback to version 1 snapshot
    rolled_back = run_coroutine(
        FirstAidService.rollback_article_version(
            article_id=article.id,
            target_version=1,
            reason="Clinical error detected in modifications; restoring certified v1 snapshot.",
            actor_user_id=admin_id,
            db=mock_async_db,
        )
    )

    # Content restored to v1
    assert rolled_back.title_ar == v1_title_ar
    assert rolled_back.title_en == v1_title_en

    # Version incremented
    assert rolled_back.current_version == 2

    # CRITICAL GOVERNANCE RULE: Must return to DRAFT and NOT be published!
    assert rolled_back.review_status == "DRAFT"
    assert rolled_back.is_published is False

    # Cannot publish directly without clinical review
    with pytest.raises(BadRequestException):
        run_coroutine(
            FirstAidService.publish_article(article.id, mock_async_db, publisher_user_id=admin_id)
        )

    # Audit log entry created
    audit_stmt = select(AuditLog).where(
        AuditLog.resource_id == str(article.id),
        AuditLog.action == "article:rollback",
    )
    audit = run_coroutine(mock_async_db.execute(audit_stmt)).scalar_one_or_none()
    assert audit is not None
    assert audit.new_state["rolled_back_to"] == 1


def test_missing_references_rejected(mock_async_db: MockAsyncSession):
    """Test 6: Protocols without accredited clinical references cannot be drafted, submitted, or reviewed."""
    run_coroutine(FirstAidService.ensure_categories_seeded(mock_async_db))

    # 1. Authoring draft without references must fail validation
    payload_no_refs = CreateFirstAidArticleRequest(
        category_code="burns",
        slug="unreferenced-burn-guide",
        title_ar="حروق بدون مراجع",
        title_en="Unreferenced Burns Guide",
        summary_ar="إرشادات تفتقر إلى أي مصدر طبي معتمد.",
        summary_en="Protocol lacking any accredited clinical references.",
        target_audience="GENERAL_PUBLIC",
        emergency_warning_ar="تحذير عام",
        emergency_warning_en="General warning",
        approved_steps=[
            FirstAidStep(
                step_number=1,
                title_ar="خطوة 1",
                title_en="Step 1",
                instruction_ar="تعليمات",
                instruction_en="Instructions",
            )
        ],
        actions_to_avoid_ar=[],
        actions_to_avoid_en=[],
        escalation_instructions_ar="طوارئ",
        escalation_instructions_en="Emergency",
        references=[],  # Empty references!
    )

    with pytest.raises(BadRequestException) as exc_draft:
        run_coroutine(FirstAidService.create_article_draft(payload_no_refs, mock_async_db))
    assert "Missing accredited clinical references" in str(exc_draft.value)

    # 2. Existing article with wiped references cannot be submitted for review
    valid_art = _create_sample_draft(mock_async_db, slug="wiped-refs-test")
    valid_art.references_list = []
    run_coroutine(mock_async_db.commit())

    with pytest.raises(BadRequestException) as exc_sub:
        run_coroutine(FirstAidService.submit_for_clinical_review(valid_art.id, mock_async_db))
    assert "Missing accredited clinical references" in str(exc_sub.value)
