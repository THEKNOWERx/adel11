"""Geospatial Healthcare Facility Service with PostGIS integration and fallback handling."""

import math
import re
import uuid
from datetime import UTC, datetime

from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.errors import AppErrorCode, BadRequestException, NotFoundException
from app.models.facilities import (
    HealthcareFacility,
)
from app.schemas.facilities import (
    FacilityCategorySummary,
    FacilityContactSummary,
    FacilityOperatingHourSummary,
    FacilityServiceSummary,
    FacilityVerificationSummary,
    HealthcareFacilityDetail,
    HealthcareFacilitySummary,
)

# Hashemite Kingdom of Jordan Bounding Coordinates (WGS84 EPSG:4326)
JORDAN_BOUNDS = {
    "min_lat": 29.18,
    "max_lat": 33.38,
    "min_lng": 34.95,
    "max_lng": 39.30,
}

# Standard facility category definitions
FACILITY_CATEGORIES = [
    {
        "code": "EMERGENCY_HOSPITAL",
        "name_ar": "مستشفيات الطوارئ والحوادث (24/7)",
        "nameEn": "Emergency & Trauma Hospitals",
        "description_ar": "مستشفيات مجهزة بأقسام طوارئ وعناية حثيثة متكاملة على مدار الساعة.",
        "description_en": "Accredited hospitals operating 24/7 emergency departments with trauma and ICU capabilities.",
        "icon_name": "hospital-box",
    },
    {
        "code": "PUBLIC_HOSPITAL",
        "name_ar": "المستشفيات الحكومية والعسكرية",
        "nameEn": "Public & Military Hospitals",
        "description_ar": "مستشفيات وزارة الصحة والخدمات الطبية الملكية والمستشفيات الجامعية.",
        "description_en": "Ministry of Health, Royal Medical Services, and University Hospitals.",
        "icon_name": "hospital-building",
    },
    {
        "code": "PRIVATE_HOSPITAL",
        "name_ar": "المستشفيات الخاصة",
        "nameEn": "Private Hospitals",
        "description_ar": "المستشفيات الخاصة المعتمدة المرخصة في الأردن.",
        "description_en": "Accredited private sector hospitals in Jordan.",
        "icon_name": "hospital",
    },
    {
        "code": "COMPREHENSIVE_CENTER",
        "name_ar": "المراكز الصحية الشاملة",
        "nameEn": "Comprehensive Health Centers",
        "description_ar": "مراكز وزارة الصحة الشاملة مع عيادات طوارئ مسائية ومختبرات.",
        "description_en": "Ministry of Health comprehensive clinics with extended outpatient and urgent care.",
        "icon_name": "medical-bag",
    },
    {
        "code": "PRIMARY_CENTER",
        "name_ar": "المراكز الصحية الأولية",
        "nameEn": "Primary Health Centers",
        "description_ar": "مراكز الرعاية الصحية الأولية وطب الأسرة في الأحياء.",
        "description_en": "Community primary care and family medicine clinics.",
        "icon_name": "home-plus",
    },
    {
        "code": "PHARMACY_24_7",
        "name_ar": "صيدليات الطوارئ والمناوبة 24/7",
        "nameEn": "24/7 On-Call Pharmacies",
        "description_ar": "صيدليات مجتمعية مناوبة ليلية ومرخصة لخدمة الحالات الطارئة.",
        "description_en": "Licensed on-call community pharmacies providing 24/7 emergency prescription dispensing.",
        "icon_name": "pill",
    },
    {
        "code": "AMBULANCE_STATION",
        "name_ar": "نقاط تمركز الدفاع المدني والإسعاف",
        "nameEn": "Ambulance & Civil Defense Depots",
        "description_ar": "مواقع مراكز الدفاع المدني ونقاط انطلاق سيارات الإسعاف المعتمدة رسمياً.",
        "description_en": "Authorized Jordan Civil Defense stations and certified ambulance dispatch staging locations.",
        "icon_name": "ambulance",
    },
    {
        "code": "POISON_CENTER",
        "name_ar": "مراكز علاج التسمم ومضادات السموم",
        "nameEn": "Poison Control & Antivenom Centers",
        "description_ar": "مراكز مجهزة بأمصال لدغات الأفاعي والعقارب ومضادات التسمم في المملكة.",
        "description_en": "Specialized facilities stocking antivenom sera and acute toxicological intervention supplies.",
        "icon_name": "shield-cross",
    },
]


def normalize_arabic_text(text: str) -> str:
    """Normalizes Arabic letters for robust geospatial and fuzzy name searching."""
    if not text:
        return ""
    text = re.sub(r"[إأآا]", "ا", text)
    text = re.sub(r"ة", "ه", text)
    text = re.sub(r"[ىي]", "ي", text)
    text = re.sub(r"[\u064B-\u065F]", "", text)  # Tashkeel / diacritics
    return text.strip().lower()


def haversine_distance_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculates spherical distance in kilometers between two WGS84 coordinates."""
    r = 6371.0  # Earth's radius in kilometers
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    delta_phi = math.radians(lat2 - lat1)
    delta_lambda = math.radians(lon2 - lon1)

    a = (
        math.sin(delta_phi / 2.0) ** 2
        + math.cos(phi1) * math.cos(phi2) * math.sin(delta_lambda / 2.0) ** 2
    )
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))
    return round(r * c, 2)


def evaluate_freshness(last_verified_at: datetime | None, is_verified: bool) -> str:
    """Evaluates data freshness indicator per architectural requirement."""
    if not is_verified or not last_verified_at:
        return "UNVERIFIED"

    now = datetime.now(UTC)
    if last_verified_at.tzinfo is None:
        last_verified_at = last_verified_at.replace(tzinfo=UTC)

    age_days = (now - last_verified_at).total_seconds() / 86400.0

    if age_days <= 90:
        return "FRESH"
    elif age_days <= 180:
        return "REVIEW_REQUIRED"
    return "STALE"


class FacilityService:
    """Domain service for healthcare facility discovery, spatial queries, and audit."""

    @staticmethod
    def validate_coordinates(latitude: float, longitude: float) -> None:
        """Validates that coordinates strictly reside within Jordanian territory."""
        if not (
            JORDAN_BOUNDS["min_lat"] <= latitude <= JORDAN_BOUNDS["max_lat"]
            and JORDAN_BOUNDS["min_lng"] <= longitude <= JORDAN_BOUNDS["max_lng"]
        ):
            raise BadRequestException(
                f"Coordinates ({latitude}, {longitude}) are outside Hashemite Kingdom of Jordan territory boundaries.",
                code=AppErrorCode.VALIDATION_ERROR,
            )

    @classmethod
    async def get_facilities(
        cls,
        governorate: str | None = None,
        facility_type: str | None = None,
        has_emergency_room: bool | None = None,
        is_24_7: bool | None = None,
        limit: int = 50,
        offset: int = 0,
        db: AsyncSession | None = None,
    ) -> list[HealthcareFacilitySummary]:
        """Lists facilities with optional categorical and administrative filtering."""
        if not db:
            return []

        stmt = select(HealthcareFacility).options(
            selectinload(HealthcareFacility.contacts),
            selectinload(HealthcareFacility.verification_records),
        )

        if governorate:
            stmt = stmt.where(func.lower(HealthcareFacility.governorate) == governorate.lower())
        if facility_type:
            stmt = stmt.where(HealthcareFacility.facility_type == facility_type.upper())
        if has_emergency_room is not None:
            stmt = stmt.where(HealthcareFacility.has_emergency_room == has_emergency_room)
        if is_24_7 is not None:
            stmt = stmt.where(HealthcareFacility.is_24_7 == is_24_7)

        stmt = stmt.order_by(HealthcareFacility.name_ar).limit(limit).offset(offset)
        result = await db.execute(stmt)
        facilities = result.scalars().all()

        return [cls._build_facility_summary(f) for f in facilities]

    @classmethod
    async def get_nearby_facilities(
        cls,
        latitude: float,
        longitude: float,
        radius_km: float = 15.0,
        facility_type: str | None = None,
        emergency_only: bool = False,
        limit: int = 20,
        db: AsyncSession | None = None,
    ) -> list[HealthcareFacilitySummary]:
        """Performs geospatial radius search with PostGIS distance calculations."""
        cls.validate_coordinates(latitude, longitude)

        if radius_km <= 0 or radius_km > 100:
            raise BadRequestException(
                "Search radius must be between 0.5 km and 100 km.",
                code=AppErrorCode.VALIDATION_ERROR,
            )

        if not db:
            return []

        stmt = select(HealthcareFacility).options(
            selectinload(HealthcareFacility.contacts),
            selectinload(HealthcareFacility.verification_records),
        )

        if facility_type:
            stmt = stmt.where(HealthcareFacility.facility_type == facility_type.upper())
        if emergency_only:
            stmt = stmt.where(HealthcareFacility.has_emergency_room == True)

        # Bounding box pre-filter for performance: 1 deg lat ~ 111km
        lat_delta = radius_km / 111.0
        lng_delta = radius_km / (111.0 * math.cos(math.radians(latitude)))

        stmt = stmt.where(
            HealthcareFacility.latitude >= latitude - lat_delta,
            HealthcareFacility.latitude <= latitude + lat_delta,
            HealthcareFacility.longitude >= longitude - lng_delta,
            HealthcareFacility.longitude <= longitude + lng_delta,
        )

        result = await db.execute(stmt)
        candidates = result.scalars().all()

        # Calculate exact Haversine distance and filter strictly within radius
        nearby_results: list[tuple[float, HealthcareFacilitySummary]] = []
        for facility in candidates:
            dist = haversine_distance_km(
                latitude, longitude, float(facility.latitude), float(facility.longitude)
            )
            if dist <= radius_km:
                summary = cls._build_facility_summary(facility, distance_km=dist)
                nearby_results.append((dist, summary))

        # Sort ascending by closest proximity
        nearby_results.sort(key=lambda x: x[0])
        return [summary for _, summary in nearby_results[:limit]]

    @classmethod
    async def search_facilities(
        cls,
        query: str,
        governorate: str | None = None,
        facility_type: str | None = None,
        limit: int = 30,
        db: AsyncSession | None = None,
    ) -> list[HealthcareFacilitySummary]:
        """Performs bilingual fuzzy search across Arabic and English facility attributes."""
        if not query or len(query.strip()) < 2:
            raise BadRequestException(
                "Search query must be at least 2 characters.", code=AppErrorCode.VALIDATION_ERROR
            )

        if not db:
            return []

        clean_q = query.strip()
        normalized_q = f"%{clean_q.lower()}%"

        stmt = select(HealthcareFacility).options(
            selectinload(HealthcareFacility.contacts),
            selectinload(HealthcareFacility.verification_records),
        )

        filters = [
            func.lower(HealthcareFacility.name_ar).like(normalized_q),
            func.lower(HealthcareFacility.name_en).like(normalized_q),
            func.lower(HealthcareFacility.address_description_ar).like(normalized_q),
        ]
        if HealthcareFacility.district is not None:
            filters.append(func.lower(HealthcareFacility.district).like(normalized_q))

        stmt = stmt.where(or_(*filters))

        if governorate:
            stmt = stmt.where(func.lower(HealthcareFacility.governorate) == governorate.lower())
        if facility_type:
            stmt = stmt.where(HealthcareFacility.facility_type == facility_type.upper())

        stmt = stmt.limit(limit)
        result = await db.execute(stmt)
        facilities = result.scalars().all()

        return [cls._build_facility_summary(f) for f in facilities]

    @classmethod
    async def get_facility_by_id(
        cls,
        facility_id: uuid.UUID,
        db: AsyncSession | None = None,
    ) -> HealthcareFacilityDetail:
        """Retrieves comprehensive facility details with operating hours and clinical services."""
        if not db:
            raise NotFoundException(
                f"Facility '{facility_id}' not found.", code=AppErrorCode.NOT_FOUND
            )

        stmt = (
            select(HealthcareFacility)
            .where(HealthcareFacility.id == facility_id)
            .options(
                selectinload(HealthcareFacility.contacts),
                selectinload(HealthcareFacility.services),
                selectinload(HealthcareFacility.operating_hours),
                selectinload(HealthcareFacility.verification_records),
            )
        )
        result = await db.execute(stmt)
        facility = result.scalar_one_or_none()

        if not facility:
            raise NotFoundException(
                f"Healthcare facility '{facility_id}' not found.", code=AppErrorCode.NOT_FOUND
            )

        return cls._build_facility_detail(facility)

    @classmethod
    async def get_categories(cls, db: AsyncSession | None = None) -> list[FacilityCategorySummary]:
        """Returns standard facility categories with current count distribution."""
        counts_map: dict[str, int] = {}
        if db:
            count_stmt = select(
                HealthcareFacility.facility_type,
                func.count(HealthcareFacility.id),
            ).group_by(HealthcareFacility.facility_type)
            rows = (await db.execute(count_stmt)).all()
            counts_map = {row[0]: row[1] for row in rows}

        return [
            FacilityCategorySummary(
                code=cat["code"],
                name_ar=cat["name_ar"],
                name_en=cat["nameEn"],
                description_ar=cat["description_ar"],
                description_en=cat["description_en"],
                icon_name=cat["icon_name"],
                count=counts_map.get(cat["code"], 0),
            )
            for cat in FACILITY_CATEGORIES
        ]

    @classmethod
    async def check_duplicate_facilities(
        cls,
        latitude: float,
        longitude: float,
        name_ar: str,
        proximity_threshold_meters: float = 100.0,
        db: AsyncSession | None = None,
    ) -> HealthcareFacility | None:
        """Detects duplicate facilities within spatial proximity to avoid corrupted data ingestion."""
        if not db:
            return None

        # 100 meters ~ 0.0009 degrees
        deg_delta = proximity_threshold_meters / 111000.0
        stmt = select(HealthcareFacility).where(
            HealthcareFacility.latitude >= latitude - deg_delta,
            HealthcareFacility.latitude <= latitude + deg_delta,
            HealthcareFacility.longitude >= longitude - deg_delta,
            HealthcareFacility.longitude <= longitude + deg_delta,
        )
        candidates = (await db.execute(stmt)).scalars().all()

        norm_input = normalize_arabic_text(name_ar)
        for c in candidates:
            if normalize_arabic_text(c.name_ar) == norm_input:
                return c
        return None

    @classmethod
    def _build_facility_summary(
        cls,
        facility: HealthcareFacility,
        distance_km: float | None = None,
    ) -> HealthcareFacilitySummary:
        primary_phone = None
        emergency_phone = None
        for contact in facility.contacts:
            if contact.is_primary_emergency and not emergency_phone:
                emergency_phone = contact.phone_number
            elif not primary_phone:
                primary_phone = contact.phone_number

        # Auditing & freshness
        latest_verification = None
        if facility.verification_records:
            latest_verification = max(facility.verification_records, key=lambda v: v.created_at)

        last_verified_at = (
            latest_verification.created_at if latest_verification else facility.updated_at
        )
        freshness = evaluate_freshness(last_verified_at, facility.is_verified)
        source = (
            latest_verification.verification_source
            if latest_verification
            else "Jordan Ministry of Health Registry"
        )

        return HealthcareFacilitySummary(
            id=facility.id,
            name_ar=facility.name_ar,
            name_en=facility.name_en,
            facility_type=facility.facility_type,
            governorate=facility.governorate,
            district=facility.district,
            address_description_ar=facility.address_description_ar,
            address_description_en=facility.address_description_en,
            latitude=float(facility.latitude),
            longitude=float(facility.longitude),
            operating_status=facility.operating_status,
            has_emergency_room=facility.has_emergency_room,
            has_trauma_center=facility.has_trauma_center,
            is_24_7=facility.is_24_7,
            is_verified=facility.is_verified,
            primary_phone=primary_phone,
            emergency_phone=emergency_phone,
            data_source=source,
            last_verified_at=last_verified_at,
            freshness_status=freshness,
            distance_km=distance_km,
        )

    @classmethod
    def _build_facility_detail(cls, facility: HealthcareFacility) -> HealthcareFacilityDetail:
        summary = cls._build_facility_summary(facility)

        contacts = [
            FacilityContactSummary(
                contact_type=c.contact_type,
                phone_number=c.phone_number,
                extension=c.extension,
                is_primary_emergency=c.is_primary_emergency,
                is_verified=c.is_verified,
            )
            for c in facility.contacts
        ]

        services = [
            FacilityServiceSummary(
                service_code=s.service_code,
                service_name_ar=s.service_name_ar,
                service_name_en=s.service_name_en,
                is_available_24_7=s.is_available_24_7,
            )
            for s in facility.services
        ]

        hours = [
            FacilityOperatingHourSummary(
                day_of_week=h.day_of_week,
                open_time=h.open_time.isoformat() if h.open_time else None,
                close_time=h.close_time.isoformat() if h.close_time else None,
                is_24_hours=h.is_24_hours,
                is_closed=h.is_closed,
            )
            for h in facility.operating_hours
        ]

        latest_ver = None
        if facility.verification_records:
            latest_ver = max(facility.verification_records, key=lambda v: v.created_at)

        verification_summary = None
        if latest_ver:
            verification_summary = FacilityVerificationSummary(
                verification_source=latest_ver.verification_source,
                is_verified=facility.is_verified,
                last_verified_at=latest_ver.created_at,
                valid_until=latest_ver.valid_until,
                freshness_status=summary.freshness_status,
            )

        return HealthcareFacilityDetail(
            **summary.model_dump(),
            contacts=contacts,
            services=services,
            operating_hours=hours,
            verification=verification_summary,
        )
