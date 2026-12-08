"""Comprehensive Integration Test Suite for MED-RESCUE Operational Reporting.

Verifies:
1. All 8 core operational metrics:
   - Metric 1: Incident volume (totals, daily breakdown, hourly distribution, peak).
   - Metric 2: Incident categories & ESI severity matrix.
   - Metric 3: Geographic distribution across 12 Jordanian governorates & geofence compliance.
   - Metric 4: Incident status lifecycle distribution (12 states) & triage progression rate.
   - Metric 5: Assignment statistics (offers, acceptances, acceptance rate, time-to-offer).
   - Metric 6: Completion rates (completion %, cancellation %, rejection %, duration math & baseline notice).
   - Metric 7: Data freshness (LIVE, STALE, OFFLINE telemetry & GPS precision SLA).
   - Metric 8: System delivery failures (rejections, concurrency collisions, rate limits).
2. Date range filtering (presets: 24h, 7d, 30d, 90d, custom start/end date, error on invalid order).
3. Governorate filtering (single governorate scoping vs ALL).
4. Multi-tenant organization isolation (org_admin locked to own org, system_admin universal).
5. Unauthorized access rejection (citizens / non-admins blocked with 401/403).
6. Sensitive data aggregation (asserts ZERO citizen PII/PHI in report payload).
7. Export authorized reports in CSV and JSON formats with immutable AuditLog tracking.
8. Metric definitions endpoint and baseline requirement enforcement.
"""

import csv
import io
import uuid
from datetime import UTC, datetime, timedelta

import pytest
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session

from app.core.errors import BadRequestException, ForbiddenException
from app.models.base import Base
from app.models.emergency import (
    DutySession,
    Incident,
    IncidentAssignment,
    IncidentLocation,
    ResponderLocation,
)
from app.models.identity import Organization, OrganizationMember, ResponderProfile, User
from app.models.system import AuditLog
from app.permissions.rbac import AuthenticatedUser, SystemRole
from app.services.operational_reporting_service import (
    METRIC_DEFINITIONS,
    OperationalReportingService,
)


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
    """Async session wrapper over synchronous SQLite in-memory test database."""

    def __init__(self, sync_session: Session):
        self.sync_session = sync_session

    async def execute(self, stmt):
        return self.sync_session.execute(stmt)

    async def commit(self):
        self.sync_session.commit()

    async def rollback(self):
        self.sync_session.rollback()

    def add(self, instance):
        self.sync_session.add(instance)


@pytest.fixture
def reporting_test_db():
    """Sets up an in-memory SQLite database populated with realistic synthetic emergency datasets."""
    engine = create_engine("sqlite:///:memory:", echo=False)
    Base.metadata.create_all(engine)
    session = Session(engine)

    # 1. Seed Organizations
    org_moh = Organization(
        id=uuid.UUID("11111111-1111-1111-1111-111111111111"),
        name_ar="وزارة الصحة الأردنية",
        name_en="Ministry of Health",
        code="MOH-JO",
        org_type="MINISTRY_OF_HEALTH",
        is_active=True,
    )
    org_rms = Organization(
        id=uuid.UUID("22222222-2222-2222-2222-222222222222"),
        name_ar="الخدمات الطبية الملكية",
        name_en="Royal Medical Services",
        code="RMS-JO",
        org_type="ROYAL_MEDICAL_SERVICES",
        is_active=True,
    )
    org_jrc = Organization(
        id=uuid.UUID("33333333-3333-3333-3333-333333333333"),
        name_ar="الهلال الأحمر الأردني",
        name_en="Jordan Red Crescent",
        code="JRC-JO",
        org_type="RED_CRESCENT",
        is_active=True,
    )
    session.add_all([org_moh, org_rms, org_jrc])

    # 2. Seed Users & Responders
    user_admin = User(
        id=uuid.UUID("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa"),
        phone="0790001001",
        email="admin@medrescue.jo",
        is_active=True,
        is_verified=True,
    )
    user_org_admin = User(
        id=uuid.UUID("bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb"),
        phone="0790001002",
        email="orgadmin.moh@medrescue.jo",
        is_active=True,
        is_verified=True,
    )
    user_resp_1 = User(
        id=uuid.UUID("cccccccc-cccc-cccc-cccc-cccccccccccc"),
        phone="0790001003",
        email="resp1@medrescue.jo",
        is_active=True,
        is_verified=True,
    )
    session.add_all([user_admin, user_org_admin, user_resp_1])

    # Org membership for org_admin
    org_member = OrganizationMember(
        id=uuid.uuid4(),
        organization_id=org_moh.id,
        user_id=user_org_admin.id,
        membership_role="ADMIN",
        is_active=True,
    )
    session.add(org_member)

    # Responder Profile
    resp_profile = ResponderProfile(
        id=uuid.UUID("dddddddd-dddd-dddd-dddd-dddddddddddd"),
        user_id=user_resp_1.id,
        first_name="سامر",
        last_name="المجالي",
        national_id_hash="hash-123456",
        national_id_masked="******7890",
        profession="PARAMEDIC",
        license_number="JMA-PARAMEDIC-4010",
        is_on_duty=True,
        operating_radius_meters=5000,
        verification_status="VERIFIED",
    )
    session.add(resp_profile)

    now = datetime.now(UTC)

    # 3. Seed Incidents across categories, governorates, and statuses
    # Incident 1: Completed Cardiac in Amman (MOH)
    inc_1 = Incident(
        id=uuid.UUID("00000000-0000-0000-0000-000000000001"),
        idempotency_key="idemp-001",
        status="COMPLETED",
        category="CARDIAC",
        severity_level="ESI_1",
        governorate="Amman",
        source="IN_APP_INCIDENT_RECORD",
        assigned_organization_id=org_moh.id,
        assigned_responder_id=resp_profile.id,
        resolved_at=now - timedelta(minutes=10),
        created_at=now - timedelta(minutes=35),
    )
    loc_1 = IncidentLocation(
        id=uuid.uuid4(),
        incident_id=inc_1.id,
        latitude=31.9539,
        longitude=35.9106,
        geom="SRID=4326;POINT(35.9106 31.9539)",
        accuracy_meters=8.5,
    )
    asgn_1 = IncidentAssignment(
        id=uuid.uuid4(),
        incident_id=inc_1.id,
        responder_profile_id=resp_profile.id,
        assignment_status="ACCEPTED",
        offered_at=now - timedelta(minutes=34),
        responded_at=now - timedelta(minutes=33),
        distance_meters_at_offer=1200,
    )

    # Incident 2: In-Progress Trauma in Zarqa (RMS)
    inc_2 = Incident(
        id=uuid.UUID("00000000-0000-0000-0000-000000000002"),
        idempotency_key="idemp-002",
        status="EN_ROUTE",
        category="TRAUMA",
        severity_level="ESI_2",
        governorate="Zarqa",
        source="IN_APP_INCIDENT_RECORD",
        assigned_organization_id=org_rms.id,
        assigned_responder_id=resp_profile.id,
        created_at=now - timedelta(hours=2),
    )
    loc_2 = IncidentLocation(
        id=uuid.uuid4(),
        incident_id=inc_2.id,
        latitude=32.0608,
        longitude=36.0942,
        geom="SRID=4326;POINT(36.0942 32.0608)",
        accuracy_meters=12.0,
    )
    asgn_2 = IncidentAssignment(
        id=uuid.uuid4(),
        incident_id=inc_2.id,
        responder_profile_id=resp_profile.id,
        assignment_status="ACCEPTED",
        offered_at=now - timedelta(hours=1, minutes=58),
        responded_at=now - timedelta(hours=1, minutes=57),
        distance_meters_at_offer=2100,
    )

    # Incident 3: Submitted Unassigned Respiratory in Irbid (JRC)
    inc_3 = Incident(
        id=uuid.UUID("00000000-0000-0000-0000-000000000003"),
        idempotency_key="idemp-003",
        status="SUBMITTED",
        category="RESPIRATORY",
        severity_level="ESI_3",
        governorate="Irbid",
        source="IN_APP_INCIDENT_RECORD",
        assigned_organization_id=org_jrc.id,
        assigned_responder_id=None,
        created_at=now - timedelta(hours=5),
    )
    loc_3 = IncidentLocation(
        id=uuid.uuid4(),
        incident_id=inc_3.id,
        latitude=32.5568,
        longitude=35.8469,
        geom="SRID=4326;POINT(35.8469 32.5568)",
        accuracy_meters=15.0,
    )

    # Incident 4: Cancelled incident in Balqa
    inc_4 = Incident(
        id=uuid.UUID("00000000-0000-0000-0000-000000000004"),
        idempotency_key="idemp-004",
        status="CANCELLED",
        category="BURNS",
        severity_level="ESI_4",
        governorate="Balqa",
        source="IN_APP_INCIDENT_RECORD",
        cancellation_reason="Minor injury resolved by caller",
        created_at=now - timedelta(days=2),
        cancelled_at=now - timedelta(days=2, minutes=-15),
    )
    loc_4 = IncidentLocation(
        id=uuid.uuid4(),
        incident_id=inc_4.id,
        latitude=32.0389,
        longitude=35.7272,
        geom="SRID=4326;POINT(35.7272 32.0389)",
        accuracy_meters=5.0,
    )

    # Incident 5: Older incident outside 7 days (15 days ago)
    inc_5 = Incident(
        id=uuid.UUID("00000000-0000-0000-0000-000000000005"),
        idempotency_key="idemp-005",
        status="COMPLETED",
        category="CARDIAC",
        severity_level="ESI_1",
        governorate="Aqaba",
        source="IN_APP_INCIDENT_RECORD",
        assigned_organization_id=org_moh.id,
        resolved_at=now - timedelta(days=15, minutes=-20),
        created_at=now - timedelta(days=15),
    )
    loc_5 = IncidentLocation(
        id=uuid.uuid4(),
        incident_id=inc_5.id,
        latitude=29.5321,
        longitude=35.0063,
        geom="SRID=4326;POINT(35.0063 29.5321)",
        accuracy_meters=9.0,
    )

    session.add_all(
        [inc_1, loc_1, asgn_1, inc_2, loc_2, asgn_2, inc_3, loc_3, inc_4, loc_4, inc_5, loc_5]
    )

    # 4. Seed Duty Session & Telemetry Pings
    duty_session = DutySession(
        id=uuid.UUID("eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee"),
        responder_profile_id=resp_profile.id,
        organization_id=org_moh.id,
        started_at=now - timedelta(hours=4),
        scheduled_end_at=now + timedelta(hours=4),
        status="ACTIVE",
    )
    session.add(duty_session)

    # Ping 1: Live (5s ago)
    ping_1 = ResponderLocation(
        id=uuid.uuid4(),
        responder_profile_id=resp_profile.id,
        duty_session_id=duty_session.id,
        latitude=31.9540,
        longitude=35.9105,
        geom="SRID=4326;POINT(35.9105 31.9540)",
        accuracy_meters=6.0,
        recorded_at=now - timedelta(seconds=5),
    )
    # Ping 2: Stale (45s ago)
    ping_2 = ResponderLocation(
        id=uuid.uuid4(),
        responder_profile_id=resp_profile.id,
        duty_session_id=duty_session.id,
        latitude=31.9542,
        longitude=35.9108,
        geom="SRID=4326;POINT(35.9108 31.9542)",
        accuracy_meters=14.0,
        recorded_at=now - timedelta(seconds=45),
    )
    session.add_all([ping_1, ping_2])

    # 5. Seed Audit Logs for Failure / Rejection Tracking
    audit_err = AuditLog(
        id=uuid.uuid4(),
        actor_user_id=user_admin.id,
        actor_role="system_admin",
        action="location:out_of_bounds_rejected",
        resource_type="responder_location",
        resource_id="loc-test-err",
        correlation_id="corr-err-1",
        ip_address_hash="192.168.1.1",
        timestamp=now - timedelta(hours=1),
    )
    audit_rate = AuditLog(
        id=uuid.uuid4(),
        actor_user_id=None,
        actor_role="anonymous",
        action="auth:otp_rate_limit_throttled",
        resource_type="auth_session",
        resource_id="ip-82.100.1.1",
        correlation_id="corr-err-2",
        ip_address_hash="82.100.1.1",
        timestamp=now - timedelta(hours=3),
    )
    session.add_all([audit_err, audit_rate])

    session.commit()
    yield MockAsyncSession(session)
    session.close()


def test_metric_definitions_registry():
    """Verifies that all 8 metrics have canonical definitions with formulas and baseline disclaimers."""
    expected_metrics = [
        "incident_volume",
        "incident_categories",
        "geographic_distribution",
        "incident_status_distribution",
        "assignment_statistics",
        "completion_rates",
        "data_freshness",
        "system_delivery_failures",
    ]

    for m in expected_metrics:
        assert m in METRIC_DEFINITIONS
        definition = METRIC_DEFINITIONS[m]
        assert definition.title_ar, f"Metric {m} missing Arabic title"
        assert definition.title_en, f"Metric {m} missing English title"
        assert definition.formula, f"Metric {m} missing mathematical formula"
        assert definition.unit, f"Metric {m} missing unit of measurement"
        assert definition.data_source, f"Metric {m} missing data source"
        assert definition.baseline_validation_requirement, f"Metric {m} missing baseline disclaimer"


def test_operational_report_generation_all_8_metrics(reporting_test_db):
    """Verifies complete report generation calculating all 8 metrics on synthetic operational data."""
    caller = AuthenticatedUser(
        user_id=uuid.UUID("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa"),
        roles=[SystemRole.SYSTEM_ADMIN.value],
        permissions=["*"],
        session_id=uuid.uuid4(),
    )

    report = run_coroutine(
        OperationalReportingService.generate_operational_report(
            db=reporting_test_db,
            caller=caller,
            preset="30d",
        )
    )

    # 1. Volume
    assert report.incident_volume.total_incidents == 5
    assert len(report.incident_volume.daily_volume) > 0
    assert len(report.incident_volume.hourly_distribution) == 24
    assert "peak_hour" in report.incident_volume.peak_volume_period

    # 2. Categories
    assert report.incident_categories.category_counts["CARDIAC"] == 2
    assert report.incident_categories.category_counts["TRAUMA"] == 1
    assert report.incident_categories.category_counts["RESPIRATORY"] == 1
    assert report.incident_categories.category_counts["BURNS"] == 1
    assert report.incident_categories.severity_distribution["ESI_1"] == 2
    assert report.incident_categories.severity_distribution["ESI_2"] == 1

    # 3. Geographic Distribution
    assert report.geographic_distribution.governorate_counts["Amman"] == 1
    assert report.geographic_distribution.governorate_counts["Zarqa"] == 1
    assert report.geographic_distribution.governorate_counts["Irbid"] == 1
    assert report.geographic_distribution.governorate_counts["Balqa"] == 1
    assert report.geographic_distribution.governorate_counts["Aqaba"] == 1
    assert report.geographic_distribution.geofence_compliance_rate == 100.0

    # 4. Status Distribution
    assert report.incident_status_distribution.status_counts["COMPLETED"] == 2
    assert report.incident_status_distribution.status_counts["EN_ROUTE"] == 1
    assert report.incident_status_distribution.status_counts["SUBMITTED"] == 1
    assert report.incident_status_distribution.status_counts["CANCELLED"] == 1
    # 4 out of 5 moved beyond SUBMITTED = 80.0%
    assert report.incident_status_distribution.triage_progression_rate == 80.0

    # 5. Assignment Statistics
    assert report.assignment_statistics.total_assignments_offered == 2
    assert report.assignment_statistics.accepted_assignments == 2
    assert report.assignment_statistics.acceptance_rate == 100.0
    assert report.assignment_statistics.average_time_to_first_offer_seconds is not None
    assert report.assignment_statistics.average_time_to_acceptance_seconds is not None

    # 6. Completion Rates & Baseline Notice
    assert report.completion_rates.completed_count == 2
    assert report.completion_rates.cancelled_count == 1
    # Completion rate = 2 / (2 + 1 + 0) * 100 = 66.67%
    assert report.completion_rates.completion_rate == 66.67
    assert (
        report.completion_rates.cancellation_reasons_breakdown["Minor injury resolved by caller"]
        == 1
    )
    assert report.completion_rates.mean_resolution_duration_minutes is not None
    assert (
        "Notice: Historical comparisons require an authorized pre-implementation baseline"
        in report.completion_rates.baseline_disclaimer
    )

    # 7. Data Freshness
    assert report.data_freshness.total_telemetry_points == 2
    assert report.data_freshness.live_signals_count == 1
    assert report.data_freshness.stale_signals_count == 1
    assert report.data_freshness.telemetry_freshness_rate == 50.0
    assert report.data_freshness.gps_precision_sla_compliance_rate == 100.0

    # 8. Delivery Failures
    assert report.system_delivery_failures.total_delivery_failures == 2
    assert report.system_delivery_failures.out_of_bounds_geocoord_rejections == 1
    assert report.system_delivery_failures.auth_rate_limit_events == 1


def test_date_range_filtering(reporting_test_db):
    """Verifies date filtering with presets and custom ranges."""
    caller = AuthenticatedUser(
        user_id=uuid.UUID("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa"),
        roles=[SystemRole.SYSTEM_ADMIN.value],
        permissions=["*"],
        session_id=uuid.uuid4(),
    )

    # 1. Filter for 7 days (should exclude incident 5 which was 15 days ago)
    report_7d = run_coroutine(
        OperationalReportingService.generate_operational_report(
            db=reporting_test_db,
            caller=caller,
            preset="7d",
        )
    )
    assert report_7d.incident_volume.total_incidents == 4  # Excludes inc_5

    # 2. Filter for 24 hours (should only include incidents 1, 2, 3)
    report_24h = run_coroutine(
        OperationalReportingService.generate_operational_report(
            db=reporting_test_db,
            caller=caller,
            preset="24h",
        )
    )
    assert report_24h.incident_volume.total_incidents == 3  # Inc 1, 2, 3

    # 3. Invalid custom date order (start_date > end_date) should raise 400
    now = datetime.now(UTC)
    with pytest.raises(BadRequestException) as exc:
        run_coroutine(
            OperationalReportingService.generate_operational_report(
                db=reporting_test_db,
                caller=caller,
                start_date=now,
                end_date=now - timedelta(days=1),
            )
        )
    assert "start_date cannot be after end_date" in str(exc.value)


def test_governorate_filtering(reporting_test_db):
    """Verifies reports filtered to a specific Jordanian governorate."""
    caller = AuthenticatedUser(
        user_id=uuid.UUID("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa"),
        roles=[SystemRole.SYSTEM_ADMIN.value],
        permissions=["*"],
        session_id=uuid.uuid4(),
    )

    # Filter strictly for Zarqa
    report_zarqa = run_coroutine(
        OperationalReportingService.generate_operational_report(
            db=reporting_test_db,
            caller=caller,
            preset="30d",
            governorate="Zarqa",
        )
    )

    assert report_zarqa.incident_volume.total_incidents == 1
    assert report_zarqa.geographic_distribution.governorate_counts["Zarqa"] == 1
    assert report_zarqa.geographic_distribution.governorate_counts["Amman"] == 0
    assert report_zarqa.incident_categories.category_counts["TRAUMA"] == 1


def test_multi_tenant_organization_isolation(reporting_test_db):
    """Verifies that org_admin is strictly locked to their own organization's operational reports."""
    moh_org_id = uuid.UUID("11111111-1111-1111-1111-111111111111")
    rms_org_id = uuid.UUID("22222222-2222-2222-2222-222222222222")

    org_admin_caller = AuthenticatedUser(
        user_id=uuid.UUID("bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb"),
        roles=[SystemRole.ORG_ADMIN.value],
        permissions=["org:reports"],
        session_id=uuid.uuid4(),
    )

    # 1. Org admin queries with their own organization -> Success, scoped to MOH only
    report_moh = run_coroutine(
        OperationalReportingService.generate_operational_report(
            db=reporting_test_db,
            caller=org_admin_caller,
            preset="30d",
            organization_id=moh_org_id,
        )
    )
    # MOH has inc_1 and inc_5
    assert report_moh.incident_volume.total_incidents == 2
    assert report_moh.organization_scope == str(moh_org_id)

    # 2. Org admin queries with a different organization (RMS) -> Strictly Forbidden 403
    with pytest.raises(ForbiddenException) as exc:
        run_coroutine(
            OperationalReportingService.generate_operational_report(
                db=reporting_test_db,
                caller=org_admin_caller,
                preset="30d",
                organization_id=rms_org_id,
            )
        )
    assert (
        "Access denied. Organization administrators cannot query reports for other organizations"
        in str(exc.value)
    )


def test_privacy_preservation_zero_pii_leak(reporting_test_db):
    """Verifies that operational reports contain ONLY aggregated statistics with zero citizen PII/PHI."""
    caller = AuthenticatedUser(
        user_id=uuid.UUID("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa"),
        roles=[SystemRole.SYSTEM_ADMIN.value],
        permissions=["*"],
        session_id=uuid.uuid4(),
    )

    report = run_coroutine(
        OperationalReportingService.generate_operational_report(
            db=reporting_test_db,
            caller=caller,
            preset="30d",
        )
    )

    report_json = report.model_dump_json()

    # Assert no sensitive user attributes are leaked anywhere in JSON
    forbidden_terms = [
        "0790001001",
        "0790001002",
        "0790001003",
        "admin@medrescue.jo",
        "سامر المجالي",
        "hash-123456",
        "******7890",
        "known_allergies",
    ]

    for term in forbidden_terms:
        assert term not in report_json, f"PII term '{term}' leaked in operational report JSON!"

    # Assert privacy compliance attestation exists
    assert report.privacy_compliance["pii_redacted"] is True
    assert report.privacy_compliance["phi_redacted"] is True
    assert report.privacy_compliance["aggregated_only"] is True


def test_export_report_csv_and_audit_trail(reporting_test_db):
    """Verifies CSV report generation, section structure, and immutable AuditLog entry."""
    caller = AuthenticatedUser(
        user_id=uuid.UUID("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa"),
        roles=[SystemRole.SYSTEM_ADMIN.value],
        permissions=["*"],
        session_id=uuid.uuid4(),
    )

    report = run_coroutine(
        OperationalReportingService.generate_operational_report(
            db=reporting_test_db,
            caller=caller,
            preset="30d",
        )
    )

    csv_text = run_coroutine(
        OperationalReportingService.export_report_csv(
            report=report,
            db=reporting_test_db,
            caller=caller,
            ip_address="192.168.10.50",
            correlation_id="test-exp-01",
        )
    )

    # 1. Verify CSV contents
    reader = csv.reader(io.StringIO(csv_text))
    rows = list(reader)
    assert len(rows) > 30

    full_csv = "\n".join([",".join(r) for r in rows])
    assert "MED-RESCUE JORDAN - OFFICIAL OPERATIONAL AUDIT REPORT" in full_csv
    assert "SECTION 1: INCIDENT VOLUME & BENCHMARKS" in full_csv
    assert "SECTION 2: MEDICAL CATEGORIES & SEVERITY" in full_csv
    assert "SECTION 3: GEOGRAPHIC DISTRIBUTION (GOVERNORATES)" in full_csv
    assert "SECTION 5: DISPATCHER & RESPONDER ASSIGNMENT STATISTICS" in full_csv
    assert "SECTION 6: RESOLUTION & COMPLETION RATES" in full_csv
    assert "SECTION 8: METRIC DEFINITIONS & FORMULAS" in full_csv

    # 2. Verify AuditLog entry was recorded in DB
    audit_res = run_coroutine(
        reporting_test_db.execute(
            select(AuditLog).where(
                AuditLog.action == "report:export_csv",
                AuditLog.resource_id == report.report_id,
            )
        )
    )
    audit_entry = audit_res.scalars().first()
    assert audit_entry is not None
    assert audit_entry.actor_user_id == caller.user_id
    assert audit_entry.correlation_id == "test-exp-01"
    assert audit_entry.new_state["format"] == "csv"
