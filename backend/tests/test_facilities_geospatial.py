"""Automated Geospatial & Facility Discovery Test Suite for MED-RESCUE."""

from datetime import datetime, timedelta, timezone
import pytest
from app.core.errors import BadRequestException, NotFoundException
from app.services.facility_service import (
    FACILITY_CATEGORIES,
    FacilityService,
    evaluate_freshness,
    haversine_distance_km,
    normalize_arabic_text,
)


def test_haversine_distance_calculation():
    """Verifies Haversine spherical distance calculation between known landmarks in Amman."""
    # Jordan University Hospital (JUH) to King Hussein Medical Center (KHMC)
    # Coordinates: JUH (32.0069, 35.8711), KHMC (31.9845, 35.8344)
    dist = haversine_distance_km(32.0069, 35.8711, 31.9845, 35.8344)
    # Expected straight-line distance is ~4.2 km
    assert 3.8 <= dist <= 4.8, f"Expected distance ~4.2 km, got {dist}"

    # Same point distance must be 0
    assert haversine_distance_km(31.95, 35.91, 31.95, 35.91) == 0.0


def test_coordinate_validation_jordan_boundaries():
    """Enforces strict territory boundary validation for Hashemite Kingdom of Jordan."""
    # Valid coordinates in Amman, Irbid, Aqaba, Zarqa
    FacilityService.validate_coordinates(31.9539, 35.9106)  # Amman
    FacilityService.validate_coordinates(32.5568, 35.8469)  # Irbid
    FacilityService.validate_coordinates(29.5321, 35.0063)  # Aqaba
    FacilityService.validate_coordinates(32.0628, 36.1032)  # Zarqa

    # Invalid coordinates outside Jordan must raise BadRequestException
    with pytest.raises(BadRequestException) as exc_cairo:
        FacilityService.validate_coordinates(30.0444, 31.2357)  # Cairo, Egypt
    assert "outside Hashemite Kingdom of Jordan" in str(exc_cairo.value)

    with pytest.raises(BadRequestException) as exc_london:
        FacilityService.validate_coordinates(51.5074, -0.1278)  # London, UK
    assert "outside Hashemite Kingdom of Jordan" in str(exc_london.value)


def test_arabic_text_normalization():
    """Verifies normalization of Arabic diacritics, hamzas, and taa marbuta for search."""
    assert normalize_arabic_text("مُسْتَشْفَى") == "مستشفي"
    assert normalize_arabic_text("الجامعة الأردنية") == "الجامعه الاردنيه"
    assert normalize_arabic_text("إسعاف") == "اسعاف"
    assert normalize_arabic_text("طَوارِئ") == "طوارئ"


def test_data_freshness_evaluation():
    """Verifies freshness indicator thresholds per architectural requirement."""
    now = datetime.now(timezone.utc)

    # 1. Verified <= 90 days ago -> FRESH
    recent_ver = now - timedelta(days=30)
    assert evaluate_freshness(recent_ver, is_verified=True) == "FRESH"

    # 2. Verified between 90 and 180 days ago -> REVIEW_REQUIRED
    due_ver = now - timedelta(days=120)
    assert evaluate_freshness(due_ver, is_verified=True) == "REVIEW_REQUIRED"

    # 3. Verified > 180 days ago -> STALE
    old_ver = now - timedelta(days=200)
    assert evaluate_freshness(old_ver, is_verified=True) == "STALE"

    # 4. Unverified facility -> UNVERIFIED
    assert evaluate_freshness(None, is_verified=False) == "UNVERIFIED"


def test_facility_categories_taxonomy():
    """Verifies standard facility category taxonomy and required metadata."""
    codes = [cat["code"] for cat in FACILITY_CATEGORIES]
    assert "EMERGENCY_HOSPITAL" in codes
    assert "PUBLIC_HOSPITAL" in codes
    assert "PRIVATE_HOSPITAL" in codes
    assert "COMPREHENSIVE_CENTER" in codes
    assert "PRIMARY_CENTER" in codes
    assert "PHARMACY_24_7" in codes
    assert "AMBULANCE_STATION" in codes
    assert "POISON_CENTER" in codes

    # Each category must have Arabic and English definitions
    for cat in FACILITY_CATEGORIES:
        assert cat["name_ar"]
        assert cat["nameEn"]
        assert cat["description_ar"]
        assert cat["description_en"]
        assert cat["icon_name"]


def test_anti_falsification_guardrails():
    """Verifies that ambulance locations represent stations, not fabricated live vehicle capacity."""
    ambulance_cat = next(cat for cat in FACILITY_CATEGORIES if cat["code"] == "AMBULANCE_STATION")
    assert "نقاط تمركز" in ambulance_cat["name_ar"]
    assert "live available units" not in ambulance_cat["description_en"].lower()
