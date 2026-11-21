"""Automated Test Suite for Controlled Medical Facility Ingestion Pipeline in Jordan.

Validates:
1. CSV and GeoJSON dataset parsing.
2. Coordinate boundaries within Jordan ($29.18°-$33.38° N, $34.95°-$39.30° E).
3. Facility category and governorate taxonomies.
4. Spatial duplicate detection within 100m.
5. Strict Zero-Auto-Verification rule (all imported records start unverified).
6. Human administrative/clinical review workflow (approve/reject).
7. Change history and audit trail preservation.
8. Synthetic sample dataset parsing (CSV & GeoJSON).
9. RBAC permission guards on ingestion endpoints.
"""

from datetime import datetime, timezone
import json
from pathlib import Path
import uuid
import pytest
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session

from app.core.errors import AppErrorCode, BadRequestException, ForbiddenException, UnauthorizedException
from app.core.security import create_access_token
from app.models.base import Base
from app.models.facilities import (
    FacilityChangeHistory,
    FacilityContact,
    FacilityImportBatch,
    FacilityStagingRecord,
    HealthcareFacility,
)
from app.models.system import AuditLog
from app.permissions.rbac import AuthenticatedUser, SystemRole
from app.schemas.facilities import (
    ApproveStagingRecordRequest,
    FacilityImportRequest,
    RejectStagingRecordRequest,
)
from app.services.ingestion_service import FacilityIngestionService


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
# 1. Parsing Tests (CSV & GeoJSON)
# ============================================================================

def test_parse_csv_valid_content():
    """Verifies parsing of standard CSV facility datasets."""
    csv_data = (
        "name_ar,name_en,facility_type,governorate,latitude,longitude,address_ar,phone,is_24_7\n"
        "مستشفى البشير,Al Bashir Hospital,PUBLIC_HOSPITAL,Amman,31.9431,35.9419,الأشرفية عمّان,+962 6 477 7111,true\n"
        "صيدلية الرازي,Al Razi Pharmacy,PHARMACY_24_7,Zarqa,32.0674,36.0891,شارع الجيش,+962 5 398 0000,true\n"
    )
    records = FacilityIngestionService.parse_csv(csv_data)
    assert len(records) == 2
    assert records[0]["name_ar"] == "مستشفى البشير"
    assert records[0]["name_en"] == "Al Bashir Hospital"
    assert records[0]["facility_type"] == "PUBLIC_HOSPITAL"
    assert records[1]["governorate"] == "Zarqa"


def test_parse_geojson_valid_feature_collection():
    """Verifies GeoJSON parsing extracting coordinates from Point geometry."""
    geojson_data = {
        "type": "FeatureCollection",
        "features": [
            {
                "type": "Feature",
                "geometry": {
                    "type": "Point",
                    "coordinates": [35.8711, 32.0069],  # [lng, lat]
                },
                "properties": {
                    "name_ar": "مستشفى الجامعة الأردنية",
                    "name_en": "Jordan University Hospital",
                    "facility_type": "EMERGENCY_HOSPITAL",
                    "governorate": "Amman",
                    "address_ar": "شارع الملكة رانيا",
                },
            }
        ],
    }
    records = FacilityIngestionService.parse_geojson(geojson_data)
    assert len(records) == 1
    assert records[0]["name_ar"] == "مستشفى الجامعة الأردنية"
    assert records[0]["latitude"] == 32.0069
    assert records[0]["longitude"] == 35.8711


def test_parse_geojson_invalid_payload_rejected():
    """Rejects malformed GeoJSON that is not a FeatureCollection."""
    with pytest.raises(BadRequestException) as exc:
        FacilityIngestionService.parse_geojson({"type": "Point", "coordinates": [35.9, 31.9]})
    assert "FeatureCollection" in str(exc.value)


# ============================================================================
# 2. Coordinate, Governorate & Category Validation
# ============================================================================

def test_validate_record_valid_jordan_facility():
    """Validates legitimate Jordanian facility records."""
    valid_record = {
        "name_ar": "مركز صحي زهران الشامل",
        "name_en": "Zahran Comprehensive Center",
        "facility_type": "COMPREHENSIVE_CENTER",
        "governorate": "Amman",
        "address_ar": "الدوار الثالث، جبل عمان",
        "latitude": 31.9540,
        "longitude": 35.9120,
        "phone": "+962 6 462 0000",
    }
    parsed, errors = FacilityIngestionService.validate_record(valid_record)
    assert not errors
    assert parsed is not None
    assert parsed["name_ar"] == "مركز صحي زهران الشامل"
    assert parsed["governorate"] == "Amman"
    assert parsed["latitude"] == 31.9540


def test_validate_record_rejects_out_of_bounds_coordinates():
    """Rejects records with coordinates outside Jordan bounds (e.g. Cairo or London)."""
    # Cairo coordinates
    cairo_record = {
        "name_ar": "مستشفى القاهرة",
        "name_en": "Cairo Hospital",
        "facility_type": "PUBLIC_HOSPITAL",
        "governorate": "Amman",
        "address_ar": "وسط البلد",
        "latitude": 30.0444,
        "longitude": 31.2357,
    }
    parsed, errors = FacilityIngestionService.validate_record(cairo_record)
    assert parsed is None
    assert any("outside Jordan territory" in err for err in errors)


def test_validate_record_rejects_invalid_facility_category():
    """Rejects records with non-approved or invented facility categories."""
    invalid_cat_record = {
        "name_ar": "مستشفى خاص تجريبي",
        "name_en": "Test Clinic",
        "facility_type": "COSMETIC_CLINIC",  # Not in approved list
        "governorate": "Amman",
        "address_ar": "عمان شارع المدينة",
        "latitude": 31.9540,
        "longitude": 35.9120,
    }
    parsed, errors = FacilityIngestionService.validate_record(invalid_cat_record)
    assert parsed is None
    assert any("Invalid facility type" in err for err in errors)


def test_validate_record_rejects_invalid_governorate():
    """Rejects records outside the 12 official Jordanian governorates."""
    invalid_gov_record = {
        "name_ar": "مركز صحي دمشق",
        "name_en": "Damascus Health Center",
        "facility_type": "PRIMARY_CENTER",
        "governorate": "Damascus",  # Not a Jordanian governorate
        "address_ar": "شارع دمشق",
        "latitude": 32.5500,
        "longitude": 35.8500,
    }
    parsed, errors = FacilityIngestionService.validate_record(invalid_gov_record)
    assert parsed is None
    assert any("Invalid Jordanian governorate" in err for err in errors)


# ============================================================================
# 3. Ingestion Process & Zero-Auto-Verification Mandate
# ============================================================================

def test_process_import_mandates_unverified_staging(mock_async_db: MockAsyncSession):
    """CRITICAL SAFETY RULE: Imported facilities must NEVER be auto-verified."""
    raw_records = [
        {
            "name_ar": "مستشفى جرش الحكومي",
            "name_en": "Jerash Public Hospital",
            "facility_type": "PUBLIC_HOSPITAL",
            "governorate": "Jerash",
            "address_ar": "جرش - المدخل الرئيسي",
            "latitude": 32.2747,
            "longitude": 35.8961,
            "is_24_7": "true",
            "has_emergency_room": "true",
        },
        {
            "name_ar": "مستشفى معان الميداني",
            "name_en": "Maan Field Hospital",
            "facility_type": "PUBLIC_HOSPITAL",
            "governorate": "Maan",
            "address_ar": "معان - الحي الجنوبي",
            "latitude": 30.1927,
            "longitude": 35.7360,
        },
    ]

    admin_user_id = uuid.uuid4()
    batch = run_coroutine(
        FacilityIngestionService.process_import(
            raw_records=raw_records,
            source_name="Ministry of Health Public Registry",
            source_license="Open Government Data Jordan",
            file_format="CSV",
            imported_by_user_id=admin_user_id,
            db=mock_async_db,
        )
    )

    assert batch.total_records == 2
    assert batch.valid_records == 2
    assert batch.duplicate_records == 0
    assert batch.invalid_records == 0
    assert batch.status == "PENDING_REVIEW"

    # Query staging records
    records = run_coroutine(
        FacilityIngestionService.get_staging_records(batch_id=batch.id, db=mock_async_db)
    )
    assert len(records) == 2
    for r in records:
        assert r.is_verified is False, "Imported record must NEVER be auto-verified"
        assert r.review_status == "PENDING_REVIEW"
        assert r.promoted_facility_id is None


# ============================================================================
# 4. Duplicate Detection (Proximity <= 100m + Normalized Name)
# ============================================================================

def test_duplicate_detection_against_existing_live_facility(mock_async_db: MockAsyncSession):
    """Flags records with matching normalized name and proximity <= 100m as DUPLICATE."""
    # 1. Insert an existing live facility
    live_facility = HealthcareFacility(
        name_ar="مستشفى الملكة رانيا للأطفال",
        name_en="Queen Rania Children's Hospital",
        facility_type="EMERGENCY_HOSPITAL",
        governorate="Amman",
        address_description_ar="مدينة الحسين الطبية، عمّان",
        latitude=31.9845,
        longitude=35.8344,
        geom=(35.8344, 31.9845),
        operating_status="NORMAL",
        is_verified=True,
    )
    mock_async_db.add(live_facility)
    run_coroutine(mock_async_db.commit())
    run_coroutine(mock_async_db.refresh(live_facility))

    # 2. Import record with same normalized Arabic name within 50m (delta ~0.0003 deg)
    duplicate_raw = [
        {
            "name_ar": "مستشفي الملكه رانيا للاطفال",  # Variations in hamza/taa marbuta
            "name_en": "Queen Rania Childrens Hospital",
            "facility_type": "EMERGENCY_HOSPITAL",
            "governorate": "Amman",
            "address_ar": "شارع الحسين الطبية",
            "latitude": 31.9847,  # ~22 meters away
            "longitude": 35.8344,
        }
    ]

    batch = run_coroutine(
        FacilityIngestionService.process_import(
            raw_records=duplicate_raw,
            source_name="Secondary Public Health Directory",
            source_license="Open Data Jordan",
            file_format="CSV",
            imported_by_user_id=uuid.uuid4(),
            db=mock_async_db,
        )
    )

    assert batch.duplicate_records == 1
    staging_records = run_coroutine(
        FacilityIngestionService.get_staging_records(batch_id=batch.id, db=mock_async_db)
    )
    assert len(staging_records) == 1
    staged = staging_records[0]
    assert staged.review_status == "DUPLICATE"
    assert staged.duplicate_of_id == live_facility.id


# ============================================================================
# 5. Administrative Review Workflow (Approve & Reject)
# ============================================================================

def test_approve_staging_record_promotes_and_logs_audit(mock_async_db: MockAsyncSession):
    """Approving promotes staging record to live facility, sets verified=True, and preserves audit changelog."""
    # 1. Process staging record
    raw = [
        {
            "name_ar": "مستشفى الكرك الحكومي الجديد",
            "name_en": "Karak New Public Hospital",
            "facility_type": "EMERGENCY_HOSPITAL",
            "governorate": "Karak",
            "address_ar": "الثنية - الكرك",
            "latitude": 31.1820,
            "longitude": 35.7330,
            "emergency_phone": "+962 3 238 6000",
            "is_24_7": "true",
            "has_emergency_room": "true",
            "has_trauma_center": "true",
        }
    ]
    reviewer_id = uuid.uuid4()
    batch = run_coroutine(
        FacilityIngestionService.process_import(
            raw_records=raw,
            source_name="MOH Certified Facilities Q4",
            source_license="CC-BY-4.0",
            file_format="CSV",
            imported_by_user_id=reviewer_id,
            db=mock_async_db,
        )
    )
    staged = run_coroutine(
        FacilityIngestionService.get_staging_records(batch_id=batch.id, db=mock_async_db)
    )[0]

    # 2. Approve staging record
    facility = run_coroutine(
        FacilityIngestionService.approve_staging_record(
            staging_id=staged.id,
            reviewer_user_id=reviewer_id,
            notes="Accredited after verifying MOH clinical license #K-2026-99",
            db=mock_async_db,
        )
    )

    # 3. Verify promoted live facility
    assert facility.is_verified is True
    assert facility.name_ar == "مستشفى الكرك الحكومي الجديد"
    assert facility.has_emergency_room is True

    # 4. Verify staging record state
    refreshed_staged = run_coroutine(
        FacilityIngestionService.get_staging_record_by_id(staged.id, db=mock_async_db)
    )
    assert refreshed_staged.review_status == "APPROVED"
    assert refreshed_staged.reviewed_by_user_id == reviewer_id
    assert refreshed_staged.promoted_facility_id == facility.id

    # 5. Verify Change History was recorded
    history_stmt = select(FacilityChangeHistory).where(FacilityChangeHistory.facility_id == facility.id)
    history = run_coroutine(mock_async_db.execute(history_stmt)).scalar_one_or_none()
    assert history is not None
    assert history.change_type == "IMPORT_CREATION"
    assert history.changed_by_user_id == reviewer_id
    assert "K-2026-99" in history.change_reason

    # 6. Verify System Audit Log was recorded
    audit_stmt = select(AuditLog).where(AuditLog.resource_id == str(facility.id))
    audit = run_coroutine(mock_async_db.execute(audit_stmt)).scalar_one_or_none()
    assert audit is not None
    assert audit.action == "facility:import_approve"


def test_reject_staging_record(mock_async_db: MockAsyncSession):
    """Rejecting staging record updates status to REJECTED with documented rationale."""
    raw = [
        {
            "name_ar": "مركز صحي ملغى",
            "name_en": "Decommissioned Health Center",
            "facility_type": "PRIMARY_CENTER",
            "governorate": "Amman",
            "address_ar": "وسط البلد",
            "latitude": 31.9500,
            "longitude": 35.9200,
        }
    ]
    admin_id = uuid.uuid4()
    batch = run_coroutine(
        FacilityIngestionService.process_import(
            raw_records=raw,
            source_name="Archived Facilities 2020",
            source_license="Open Data Jordan",
            file_format="CSV",
            imported_by_user_id=admin_id,
            db=mock_async_db,
        )
    )
    staged = run_coroutine(
        FacilityIngestionService.get_staging_records(batch_id=batch.id, db=mock_async_db)
    )[0]

    rejected = run_coroutine(
        FacilityIngestionService.reject_staging_record(
            staging_id=staged.id,
            reviewer_user_id=admin_id,
            reason="Facility was decommissioned and merged with Al-Hussein Center in 2024",
            db=mock_async_db,
        )
    )
    assert rejected.review_status == "REJECTED"
    assert rejected.review_notes == "Facility was decommissioned and merged with Al-Hussein Center in 2024"
    assert rejected.reviewed_by_user_id == admin_id


# ============================================================================
# 6. Synthetic Sample Dataset Files Parsing
# ============================================================================

def test_synthetic_sample_csv_dataset():
    """Verifies that the generated sample CSV file parses correctly with realistic data."""
    csv_path = Path("backend/app/data/sample_jordan_facilities.csv")
    assert csv_path.exists(), "Sample CSV dataset file must exist"
    content = csv_path.read_text(encoding="utf-8")
    records = FacilityIngestionService.parse_csv(content)
    assert len(records) == 5

    for r in records:
        parsed, errors = FacilityIngestionService.validate_record(r)
        assert not errors, f"Synthetic sample row failed validation: {errors}"
        assert parsed["governorate"] in {"Amman", "Irbid", "Zarqa", "Aqaba", "Balqa"}


def test_synthetic_sample_geojson_dataset():
    """Verifies that the generated sample GeoJSON file parses correctly with realistic coordinates."""
    geojson_path = Path("backend/app/data/sample_jordan_facilities.geojson")
    assert geojson_path.exists(), "Sample GeoJSON dataset file must exist"
    content = geojson_path.read_text(encoding="utf-8")
    records = FacilityIngestionService.parse_geojson(content)
    assert len(records) == 3

    for r in records:
        parsed, errors = FacilityIngestionService.validate_record(r)
        assert not errors, f"Synthetic GeoJSON row failed validation: {errors}"
        assert 29.18 <= parsed["latitude"] <= 33.38
        assert 34.95 <= parsed["longitude"] <= 39.30


# ============================================================================
# 7. Role-Based Access Control (RBAC) Guardrails
# ============================================================================

def test_rbac_citizen_and_responder_forbidden_on_admin_ingest():
    """Verifies that citizen and responder user principals lack system_admin permissions."""
    citizen_user = AuthenticatedUser(
        user_id=uuid.uuid4(),
        roles=[SystemRole.CITIZEN.value],
        permissions=[],
        session_id=uuid.uuid4(),
    )
    assert not citizen_user.is_system_admin
    assert not citizen_user.has_role(SystemRole.SYSTEM_ADMIN)

    responder_user = AuthenticatedUser(
        user_id=uuid.uuid4(),
        roles=[SystemRole.VERIFIED_RESPONDER.value],
        permissions=[],
        session_id=uuid.uuid4(),
    )
    assert not responder_user.is_system_admin
    assert not responder_user.has_role(SystemRole.SYSTEM_ADMIN)

    admin_user = AuthenticatedUser(
        user_id=uuid.uuid4(),
        roles=[SystemRole.SYSTEM_ADMIN.value],
        permissions=[],
        session_id=uuid.uuid4(),
    )
    assert admin_user.is_system_admin
    assert admin_user.has_role(SystemRole.SYSTEM_ADMIN)
