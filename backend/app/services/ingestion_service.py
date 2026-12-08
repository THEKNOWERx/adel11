"""Medical Facility Ingestion Pipeline Service for MED-RESCUE Jordan.

Handles CSV & GeoJSON parsing, coordinate verification, duplicate detection,
normalization, administrative staging review, and historical changelog tracking.
"""

import csv
import io
import json
import uuid
from datetime import UTC, datetime
from typing import Any

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import AppErrorCode, BadRequestException, NotFoundException
from app.models.facilities import (
    FacilityChangeHistory,
    FacilityContact,
    FacilityImportBatch,
    FacilityStagingRecord,
    HealthcareFacility,
)
from app.models.system import AuditLog
from app.services.facility_service import (
    JORDAN_BOUNDS,
    haversine_distance_km,
    normalize_arabic_text,
)

VALID_GOVERNORATES = {
    "Amman",
    "Zarqa",
    "Irbid",
    "Aqaba",
    "Mafraq",
    "Jerash",
    "Ajloun",
    "Balqa",
    "Madaba",
    "Karak",
    "Tafilah",
    "Maan",
}

VALID_FACILITY_TYPES = {
    "EMERGENCY_HOSPITAL",
    "PUBLIC_HOSPITAL",
    "PRIVATE_HOSPITAL",
    "COMPREHENSIVE_CENTER",
    "PRIMARY_CENTER",
    "PHARMACY_24_7",
    "POISON_CENTER",
}


class FacilityIngestionService:
    """Enterprise Ingestion Pipeline for Controlled Geospatial Datasets."""

    @classmethod
    def parse_csv(cls, file_content: str) -> list[dict[str, Any]]:
        """Parses CSV dataset text into standardized dictionary records."""
        records: list[dict[str, Any]] = []
        stream = io.StringIO(file_content.strip())
        reader = csv.DictReader(stream)

        for row in reader:
            clean_row = {k.strip(): (v.strip() if v else None) for k, v in row.items()}
            records.append(clean_row)
        return records

    @classmethod
    def parse_geojson(cls, geojson_content: str | dict[str, Any]) -> list[dict[str, Any]]:
        """Parses GeoJSON FeatureCollection with Point geometry into flat facility records."""
        try:
            data = (
                json.loads(geojson_content) if isinstance(geojson_content, str) else geojson_content
            )
        except (json.JSONDecodeError, ValueError) as exc:
            raise BadRequestException(
                f"Invalid JSON syntax in GeoJSON upload: {exc}", code=AppErrorCode.VALIDATION_ERROR
            ) from exc

        if (
            not isinstance(data, dict)
            or data.get("type") != "FeatureCollection"
            or "features" not in data
        ):
            raise BadRequestException(
                "GeoJSON must be a valid FeatureCollection.", code=AppErrorCode.VALIDATION_ERROR
            )

        records: list[dict[str, Any]] = []
        for feature in data.get("features", []):
            geom = feature.get("geometry", {})
            props = feature.get("properties", {})

            if (
                geom.get("type") != "Point"
                or not geom.get("coordinates")
                or len(geom["coordinates"]) < 2
            ):
                continue

            lng, lat = geom["coordinates"][0], geom["coordinates"][1]

            record = {
                **props,
                "latitude": lat,
                "longitude": lng,
            }
            records.append(record)
        return records

    @classmethod
    def validate_record(cls, raw: dict[str, Any]) -> tuple[dict[str, Any] | None, list[str]]:
        """Validates all spatial and clinical fields against strict Jordanian constraints."""
        errors: list[str] = []

        # 1. Names
        name_ar = raw.get("name_ar") or raw.get("Name_Ar") or raw.get("name")
        name_en = raw.get("name_en") or raw.get("Name_En") or raw.get("name_eng")

        if not name_ar or len(name_ar.strip()) < 3:
            errors.append("Missing or invalid Arabic name (minimum 3 characters).")
        if not name_en or len(name_en.strip()) < 3:
            errors.append("Missing or invalid English name (minimum 3 characters).")

        # 2. Coordinates
        try:
            lat = float(raw.get("latitude") or raw.get("lat") or 0)
            lng = float(raw.get("longitude") or raw.get("lng") or raw.get("lon") or 0)

            if not (
                JORDAN_BOUNDS["min_lat"] <= lat <= JORDAN_BOUNDS["max_lat"]
                and JORDAN_BOUNDS["min_lng"] <= lng <= JORDAN_BOUNDS["max_lng"]
            ):
                errors.append(
                    f"Coordinates ({lat}, {lng}) outside Jordan territory ({JORDAN_BOUNDS['min_lat']}-{JORDAN_BOUNDS['max_lat']}, {JORDAN_BOUNDS['min_lng']}-{JORDAN_BOUNDS['max_lng']})."
                )
        except (ValueError, TypeError):
            lat, lng = 0.0, 0.0
            errors.append("Invalid numeric coordinates.")

        # 3. Facility Type
        ftype = (raw.get("facility_type") or raw.get("type") or "").upper()
        if ftype not in VALID_FACILITY_TYPES:
            errors.append(
                f"Invalid facility type '{ftype}'. Allowed: {', '.join(sorted(VALID_FACILITY_TYPES))}."
            )

        # 4. Governorate
        gov_raw = raw.get("governorate") or raw.get("Governorate") or ""
        # Match case-insensitively
        matched_gov = next((g for g in VALID_GOVERNORATES if g.lower() == gov_raw.lower()), None)
        if not matched_gov:
            errors.append(f"Invalid Jordanian governorate '{gov_raw}'.")

        # 5. Address
        addr_ar = raw.get("address_ar") or raw.get("address_description_ar") or raw.get("address")
        if not addr_ar or len(addr_ar.strip()) < 3:
            errors.append("Missing or insufficient Arabic address description.")

        if errors or name_ar is None or name_en is None or addr_ar is None:
            return None, errors

        # Normalized, clean staging dictionary
        parsed: dict[str, Any] = {
            "name_ar": str(name_ar).strip(),
            "name_en": str(name_en).strip(),
            "facility_type": ftype,
            "governorate": matched_gov,
            "district": (raw.get("district") or "").strip() or None,
            "address_ar": str(addr_ar).strip(),
            "address_en": (raw.get("address_en") or raw.get("address_description_en") or "").strip()
            or None,
            "latitude": lat,
            "longitude": lng,
            "phone": raw.get("phone") or raw.get("phone_number"),
            "emergency_phone": raw.get("emergency_phone"),
            "is_24_7": str(raw.get("is_24_7", "false")).lower() in ("true", "1", "yes"),
            "has_emergency_room": str(raw.get("has_emergency_room", "false")).lower()
            in ("true", "1", "yes"),
            "has_trauma_center": str(raw.get("has_trauma_center", "false")).lower()
            in ("true", "1", "yes"),
        }
        return parsed, []

    @classmethod
    async def detect_duplicate(
        cls,
        parsed_record: dict[str, Any],
        db: AsyncSession,
        proximity_meters: float = 100.0,
    ) -> uuid.UUID | None:
        """Checks for existing facility matching normalized names or spatial proximity <= 100m."""
        lat = parsed_record["latitude"]
        lng = parsed_record["longitude"]
        deg_delta = proximity_meters / 111000.0

        stmt = select(HealthcareFacility).where(
            HealthcareFacility.latitude >= lat - deg_delta,
            HealthcareFacility.latitude <= lat + deg_delta,
            HealthcareFacility.longitude >= lng - deg_delta,
            HealthcareFacility.longitude <= lng + deg_delta,
        )
        candidates = (await db.execute(stmt)).scalars().all()

        norm_ar = normalize_arabic_text(parsed_record["name_ar"])
        norm_en = parsed_record["name_en"].lower().strip()

        for c in candidates:
            # 1. Proximity check
            dist_km = haversine_distance_km(lat, lng, float(c.latitude), float(c.longitude))
            if dist_km * 1000.0 <= proximity_meters:
                # 2. Name check
                if (
                    normalize_arabic_text(c.name_ar) == norm_ar
                    or c.name_en.lower().strip() == norm_en
                ):
                    return c.id
        return None

    @classmethod
    async def process_import(
        cls,
        raw_records: list[dict[str, Any]],
        source_name: str,
        source_license: str,
        file_format: str,
        imported_by_user_id: uuid.UUID | None,
        db: AsyncSession,
    ) -> FacilityImportBatch:
        """Processes import batch: validates records, detects duplicates, stages items for review."""
        if not source_name or not source_license:
            raise BadRequestException(
                "Source dataset name and license terms are mandatory.",
                code=AppErrorCode.VALIDATION_ERROR,
            )

        batch = FacilityImportBatch(
            source_name=source_name,
            source_license=source_license,
            file_format=file_format.upper(),
            total_records=len(raw_records),
            status="PENDING_REVIEW",
            imported_by_user_id=imported_by_user_id,
        )
        db.add(batch)
        await db.flush()

        valid_count = 0
        dup_count = 0
        invalid_count = 0

        for raw in raw_records:
            parsed, errors = cls.validate_record(raw)

            if errors:
                invalid_count += 1
                staging = FacilityStagingRecord(
                    batch_id=batch.id,
                    name_ar=raw.get("name_ar") or raw.get("name") or "غير محدد",
                    name_en=raw.get("name_en") or "Unspecified",
                    facility_type=raw.get("facility_type") or "UNSPECIFIED",
                    governorate=raw.get("governorate") or "Amman",
                    address_ar=raw.get("address_ar") or "غير محدد",
                    latitude=float(raw.get("latitude") or 31.95),
                    longitude=float(raw.get("longitude") or 35.91),
                    is_verified=False,  # MANDATORY: Never automatically verified
                    review_status="REJECTED",
                    validation_errors={"errors": errors},
                    raw_payload=raw,
                )
                db.add(staging)
                continue

            if not parsed:
                continue

            # Check duplicate against live facilities
            dup_id = await cls.detect_duplicate(parsed, db)
            if dup_id:
                dup_count += 1
                review_status = "DUPLICATE"
            else:
                valid_count += 1
                review_status = "PENDING_REVIEW"

            staging = FacilityStagingRecord(
                batch_id=batch.id,
                name_ar=parsed["name_ar"],
                name_en=parsed["name_en"],
                facility_type=parsed["facility_type"],
                governorate=parsed["governorate"],
                district=parsed["district"],
                address_ar=parsed["address_ar"],
                address_en=parsed["address_en"],
                latitude=parsed["latitude"],
                longitude=parsed["longitude"],
                phone=parsed["phone"],
                emergency_phone=parsed["emergency_phone"],
                is_24_7=parsed["is_24_7"],
                has_emergency_room=parsed["has_emergency_room"],
                has_trauma_center=parsed["has_trauma_center"],
                is_verified=False,  # MANDATORY: Staged records start as unverified
                review_status=review_status,
                duplicate_of_id=dup_id,
                raw_payload=raw,
            )
            db.add(staging)

        batch.valid_records = valid_count
        batch.duplicate_records = dup_count
        batch.invalid_records = invalid_count
        await db.commit()
        await db.refresh(batch)
        return batch

    @classmethod
    async def approve_staging_record(
        cls,
        staging_id: uuid.UUID,
        reviewer_user_id: uuid.UUID,
        notes: str | None,
        db: AsyncSession,
    ) -> HealthcareFacility:
        """Administrative Review: Promotes validated staging record to live published facility."""
        stmt = select(FacilityStagingRecord).where(FacilityStagingRecord.id == staging_id)
        staging = (await db.execute(stmt)).scalar_one_or_none()

        if not staging:
            raise NotFoundException(
                f"Staging record '{staging_id}' not found.", code=AppErrorCode.NOT_FOUND
            )

        if staging.review_status == "APPROVED":
            raise BadRequestException(
                "Staging record is already approved and published.", code=AppErrorCode.CONFLICT
            )

        # 1. Promote to live HealthcareFacility
        facility = HealthcareFacility(
            name_ar=staging.name_ar,
            name_en=staging.name_en,
            facility_type=staging.facility_type,
            governorate=staging.governorate,
            district=staging.district,
            address_description_ar=staging.address_ar,
            address_description_en=staging.address_en,
            latitude=staging.latitude,
            longitude=staging.longitude,
            geom=(float(staging.longitude), float(staging.latitude)),
            operating_status="NORMAL",
            has_emergency_room=staging.has_emergency_room,
            has_trauma_center=staging.has_trauma_center,
            is_24_7=staging.is_24_7,
            is_verified=True,  # Officially verified upon clinical/admin approval!
        )
        db.add(facility)
        await db.flush()

        # 2. Add contact if phone provided
        if staging.phone or staging.emergency_phone:
            contact = FacilityContact(
                facility_id=facility.id,
                contact_type="EMERGENCY_DESK" if staging.emergency_phone else "RECEPTION",
                phone_number=staging.emergency_phone or staging.phone or "060000000",
                is_primary_emergency=bool(staging.emergency_phone),
                is_verified=True,
            )
            db.add(contact)

        # 3. Update Staging Record
        staging.review_status = "APPROVED"
        staging.reviewed_by_user_id = reviewer_user_id
        staging.reviewed_at = datetime.now(UTC)
        staging.review_notes = notes
        staging.promoted_facility_id = facility.id

        # 4. Record Change History (Preserve historical change audit)
        history = FacilityChangeHistory(
            facility_id=facility.id,
            changed_by_user_id=reviewer_user_id,
            change_type="IMPORT_CREATION",
            old_values=None,
            new_values={
                "name_ar": facility.name_ar,
                "name_en": facility.name_en,
                "facility_type": facility.facility_type,
                "governorate": facility.governorate,
                "latitude": float(facility.latitude),
                "longitude": float(facility.longitude),
                "is_verified": True,
            },
            change_reason=f"Approved from batch staging record {staging.id}. Notes: {notes or 'N/A'}",
        )
        db.add(history)

        # 5. Append-only system audit log
        audit = AuditLog(
            actor_user_id=reviewer_user_id,
            actor_role="admin",
            action="facility:import_approve",
            resource_type="facility",
            resource_id=str(facility.id),
            old_state=None,
            new_state={"staging_id": str(staging.id), "name_ar": facility.name_ar},
            correlation_id=f"ingest-appr-{staging.id}",
            ip_address_hash="internal-pipeline",
        )
        db.add(audit)

        await db.commit()
        await db.refresh(facility)
        return facility

    @classmethod
    async def reject_staging_record(
        cls,
        staging_id: uuid.UUID,
        reviewer_user_id: uuid.UUID,
        reason: str,
        db: AsyncSession,
    ) -> FacilityStagingRecord:
        """Administrative Review: Rejects staging record with explicit reason."""
        stmt = select(FacilityStagingRecord).where(FacilityStagingRecord.id == staging_id)
        staging = (await db.execute(stmt)).scalar_one_or_none()

        if not staging:
            raise NotFoundException(
                f"Staging record '{staging_id}' not found.", code=AppErrorCode.NOT_FOUND
            )

        staging.review_status = "REJECTED"
        staging.reviewed_by_user_id = reviewer_user_id
        staging.reviewed_at = datetime.now(UTC)
        staging.review_notes = reason

        await db.commit()
        await db.refresh(staging)
        return staging

    @classmethod
    async def get_batches(
        cls,
        limit: int = 50,
        offset: int = 0,
        db: AsyncSession | None = None,
    ) -> list[FacilityImportBatch]:
        """Lists import batches ordered by latest creation."""
        if db is None:
            return []
        stmt = (
            select(FacilityImportBatch)
            .order_by(FacilityImportBatch.created_at.desc())
            .limit(limit)
            .offset(offset)
        )
        return list((await db.execute(stmt)).scalars().all())

    @classmethod
    async def get_batch_by_id(
        cls,
        batch_id: uuid.UUID,
        db: AsyncSession,
    ) -> FacilityImportBatch:
        """Retrieves an import batch by ID."""
        stmt = select(FacilityImportBatch).where(FacilityImportBatch.id == batch_id)
        batch = (await db.execute(stmt)).scalar_one_or_none()
        if not batch:
            raise NotFoundException(
                f"Import batch '{batch_id}' not found.", code=AppErrorCode.NOT_FOUND
            )
        return batch

    @classmethod
    async def get_staging_records(
        cls,
        batch_id: uuid.UUID | None = None,
        review_status: str | None = None,
        limit: int = 50,
        offset: int = 0,
        db: AsyncSession | None = None,
    ) -> list[FacilityStagingRecord]:
        """Lists staged facility records filtered by batch and review status."""
        if db is None:
            return []
        stmt = select(FacilityStagingRecord)
        if batch_id:
            stmt = stmt.where(FacilityStagingRecord.batch_id == batch_id)
        if review_status:
            stmt = stmt.where(FacilityStagingRecord.review_status == review_status.upper())
        stmt = stmt.order_by(FacilityStagingRecord.created_at.asc()).limit(limit).offset(offset)
        return list((await db.execute(stmt)).scalars().all())

    @classmethod
    async def get_staging_record_by_id(
        cls,
        staging_id: uuid.UUID,
        db: AsyncSession,
    ) -> FacilityStagingRecord:
        """Retrieves a single staging record by ID."""
        stmt = select(FacilityStagingRecord).where(FacilityStagingRecord.id == staging_id)
        record = (await db.execute(stmt)).scalar_one_or_none()
        if not record:
            raise NotFoundException(
                f"Staging record '{staging_id}' not found.", code=AppErrorCode.NOT_FOUND
            )
        return record
