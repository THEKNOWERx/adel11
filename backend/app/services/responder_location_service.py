"""Secure Responder Location & Duty Session Management Service for MED-RESCUE Jordan.

Enforces:
1. Explicit consent verification under Jordan Personal Data Protection Law (PDPL).
2. Authorized, unexpired duty sessions.
3. Coordinates validation within Hashemite Kingdom of Jordan borders.
4. Accuracy enforcement (horizontal error <= 100 meters).
5. Freshness indicators & stale location detection (zero false "LIVE" status).
6. Cross-organization tenant isolation with mandatory access auditing.
7. Statutory 24-hour location telemetry retention purge.
8. Real-time subscription and duty termination dispatch.
"""

import math
import uuid
from datetime import UTC, datetime, timedelta

from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import (
    AppErrorCode,
    BadRequestException,
    ConflictException,
    ForbiddenException,
    NotFoundException,
)
from app.models.emergency import DutySession, ResponderLocation
from app.models.identity import OrganizationMember, ResponderProfile
from app.models.privacy import DataRetentionRecord
from app.models.system import AuditLog
from app.permissions.rbac import AuthenticatedUser, SystemRole
from app.schemas.responder_location import (
    DutySessionStatus,
    EndDutySessionRequest,
    LocationFreshness,
    ResponderLocationResponse,
    StartDutySessionRequest,
    SubmitLocationRequest,
)

# Geographic Bounding Box for Jordan (WGS84 EPSG:4326)
JORDAN_BOUNDS = {
    "min_lat": 29.18,
    "max_lat": 33.38,
    "min_lng": 34.95,
    "max_lng": 39.30,
}

# Freshness thresholds in seconds
LIVE_THRESHOLD_SECONDS = 60.0
STALE_THRESHOLD_SECONDS = 300.0


def _ensure_utc(dt: datetime | None) -> datetime | None:
    if dt is None:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=UTC)
    return dt


class ResponderLocationService:
    """Core domain service for secure duty session and location telemetry management."""

    @classmethod
    async def get_responder_profile(
        cls,
        user_id: uuid.UUID,
        db: AsyncSession,
    ) -> ResponderProfile:
        """Retrieves and verifies active responder profile."""
        stmt = select(ResponderProfile).where(ResponderProfile.user_id == user_id)
        profile = (await db.execute(stmt)).scalar_one_or_none()
        if not profile:
            raise NotFoundException(
                "Responder profile not found for this user account.",
                code=AppErrorCode.NOT_FOUND,
            )

        if profile.verification_status != "VERIFIED":
            raise ForbiddenException(
                f"Responder profile verification status is '{profile.verification_status}'. Only VERIFIED responders may operate.",
                code=AppErrorCode.UNAUTHORIZED_TRACKING,
            )

        return profile

    @classmethod
    async def start_duty_session(
        cls,
        caller: AuthenticatedUser,
        payload: StartDutySessionRequest,
        db: AsyncSession,
        ip_address: str = "127.0.0.1",
    ) -> DutySession:
        """Authorizes and begins an active responder shift with explicit consent."""
        if not caller.has_role(SystemRole.VERIFIED_RESPONDER):
            raise ForbiddenException(
                "Access denied: Only verified emergency responders may initiate duty sessions.",
                code=AppErrorCode.FORBIDDEN,
            )
        # 1. Validate responder profile
        profile = await cls.get_responder_profile(caller.user_id, db)

        # 2. Validate explicit consent
        if not payload.consent_granted:
            raise ForbiddenException(
                "Explicit consent for duty location tracking is required under Jordan Personal Data Protection Law.",
                code=AppErrorCode.MISSING_CONSENT,
            )

        # 3. Validate Organization Membership (Multi-tenant check)
        org_stmt = select(OrganizationMember).where(
            OrganizationMember.organization_id == payload.organization_id,
            OrganizationMember.user_id == caller.user_id,
            OrganizationMember.is_active.is_(True),
        )
        membership = (await db.execute(org_stmt)).scalar_one_or_none()
        if not membership and not caller.is_system_admin:
            raise ForbiddenException(
                f"You do not possess an active membership in organization '{payload.organization_id}'.",
                code=AppErrorCode.CROSS_TENANT_ACCESS_DENIED,
            )

        now_utc = datetime.now(UTC)
        scheduled_end_at = now_utc + timedelta(hours=payload.shift_duration_hours)

        # 4. Close any existing dangling active sessions for this responder
        prev_stmt = select(DutySession).where(
            DutySession.responder_profile_id == profile.id,
            DutySession.status == DutySessionStatus.ACTIVE.value,
        )
        prev_sessions = (await db.execute(prev_stmt)).scalars().all()
        for prev in prev_sessions:
            prev.status = DutySessionStatus.ENDED.value
            prev.ended_at = now_utc
            prev.termination_reason = "SUPERSEDED_BY_NEW_DUTY_SESSION"

        # 5. Create new DutySession
        duty_session = DutySession(
            responder_profile_id=profile.id,
            organization_id=payload.organization_id,
            started_at=now_utc,
            scheduled_end_at=scheduled_end_at,
            status=DutySessionStatus.ACTIVE.value,
            consent_granted=True,
            consent_recorded_at=now_utc,
            operating_radius_meters=payload.operating_radius_meters,
        )
        db.add(duty_session)

        # 6. Update ResponderProfile readiness
        profile.is_on_duty = True
        profile.operating_radius_meters = payload.operating_radius_meters

        # 7. Audit log entry
        audit = AuditLog(
            actor_user_id=caller.user_id,
            actor_role=caller.roles[0] if caller.roles else "verified_responder",
            action="duty_session:start",
            resource_type="duty_session",
            resource_id=str(duty_session.id),
            new_state={
                "status": "ACTIVE",
                "organization_id": str(payload.organization_id),
                "scheduled_end_at": scheduled_end_at.isoformat(),
                "operating_radius_meters": payload.operating_radius_meters,
            },
            correlation_id=f"duty-start-{duty_session.id}",
            ip_address_hash=ip_address,
        )
        db.add(audit)

        await db.commit()
        await db.refresh(duty_session)
        return duty_session

    @classmethod
    async def get_active_duty_session(
        cls,
        responder_profile_id: uuid.UUID,
        db: AsyncSession,
    ) -> DutySession | None:
        """Retrieves active duty session and enforces shift expiration."""
        stmt = (
            select(DutySession)
            .where(
                DutySession.responder_profile_id == responder_profile_id,
                DutySession.status == DutySessionStatus.ACTIVE.value,
            )
            .order_by(DutySession.started_at.desc())
        )
        duty_session = (await db.execute(stmt)).scalars().first()
        if not duty_session:
            return None

        # Check expiration
        now_utc = datetime.now(UTC)
        sched_end = _ensure_utc(duty_session.scheduled_end_at)
        if sched_end and now_utc > sched_end:
            duty_session.status = DutySessionStatus.EXPIRED.value
            duty_session.ended_at = sched_end
            duty_session.termination_reason = "SHIFT_TIME_EXPIRED"

            # Turn off duty in profile
            prof_stmt = select(ResponderProfile).where(ResponderProfile.id == responder_profile_id)
            profile = (await db.execute(prof_stmt)).scalar_one_or_none()
            if profile:
                profile.is_on_duty = False

            await db.commit()
            return None

        return duty_session

    @classmethod
    async def end_duty_session(
        cls,
        caller: AuthenticatedUser,
        payload: EndDutySessionRequest,
        db: AsyncSession,
        ip_address: str = "127.0.0.1",
    ) -> DutySession:
        """Concludes or terminates an active responder duty shift."""
        profile = await cls.get_responder_profile(caller.user_id, db)

        # Retrieve target session or current active session
        stmt = select(DutySession).where(
            DutySession.responder_profile_id == profile.id,
            DutySession.status == DutySessionStatus.ACTIVE.value,
        )
        if payload.duty_session_id:
            stmt = select(DutySession).where(
                DutySession.id == payload.duty_session_id,
                DutySession.responder_profile_id == profile.id,
            )

        duty_session = (await db.execute(stmt)).scalars().first()
        if not duty_session:
            raise NotFoundException(
                "No active duty session found to conclude.",
                code=AppErrorCode.NOT_FOUND,
            )

        now_utc = datetime.now(UTC)
        duty_session.status = DutySessionStatus.ENDED.value
        duty_session.ended_at = now_utc
        duty_session.termination_reason = payload.termination_reason
        duty_session.ended_by_user_id = caller.user_id

        # Update responder profile
        profile.is_on_duty = False

        audit = AuditLog(
            actor_user_id=caller.user_id,
            actor_role=caller.roles[0] if caller.roles else "verified_responder",
            action="duty_session:end",
            resource_type="duty_session",
            resource_id=str(duty_session.id),
            new_state={
                "status": "ENDED",
                "termination_reason": payload.termination_reason,
                "ended_at": now_utc.isoformat(),
            },
            correlation_id=f"duty-end-{duty_session.id}",
            ip_address_hash=ip_address,
        )
        db.add(audit)

        await db.commit()
        await db.refresh(duty_session)
        return duty_session

    @classmethod
    async def record_location(
        cls,
        caller: AuthenticatedUser,
        payload: SubmitLocationRequest,
        db: AsyncSession,
    ) -> ResponderLocation:
        """Records a verified telemetry update during active, authorized duty."""
        # 1. Validate responder profile
        profile = await cls.get_responder_profile(caller.user_id, db)

        # 2. Validate active, unexpired duty session
        duty_session = await cls.get_active_duty_session(profile.id, db)
        if not duty_session:
            # Check if there is an expired duty session
            expired_stmt = (
                select(DutySession)
                .where(
                    DutySession.responder_profile_id == profile.id,
                    DutySession.status == DutySessionStatus.EXPIRED.value,
                )
                .order_by(DutySession.scheduled_end_at.desc())
            )
            recent_expired = (await db.execute(expired_stmt)).scalars().first()
            if recent_expired:
                raise ForbiddenException(
                    "Duty session has expired. Location tracking is strictly prohibited outside authorized duty shifts.",
                    code=AppErrorCode.DUTY_SESSION_EXPIRED,
                )
            raise ForbiddenException(
                "Cannot submit location telemetry while off-duty. Please start an authorized duty session first.",
                code=AppErrorCode.DUTY_SESSION_INACTIVE,
            )

        # 3. Validate explicit consent
        if not duty_session.consent_granted:
            raise ForbiddenException(
                "Telemetry tracking consent is missing or has been revoked.",
                code=AppErrorCode.MISSING_CONSENT,
            )

        # 4. Validate Jordan territory bounds
        if not (
            JORDAN_BOUNDS["min_lat"] <= payload.latitude <= JORDAN_BOUNDS["max_lat"]
            and JORDAN_BOUNDS["min_lng"] <= payload.longitude <= JORDAN_BOUNDS["max_lng"]
        ):
            raise BadRequestException(
                "Coordinates fall outside Hashemite Kingdom of Jordan borders.",
                code=AppErrorCode.OUT_OF_BOUNDS_LOCATION,
            )

        # 5. Validate accuracy threshold (max 100 meters for life safety operations)
        if payload.accuracy_meters > 100.0:
            raise BadRequestException(
                f"Location accuracy error ({payload.accuracy_meters:.1f}m) exceeds permitted operational threshold (max 100m).",
                code=AppErrorCode.INACCURATE_LOCATION,
            )

        # 6. Validate hardware timestamps (prevent stale or future telemetry)
        now_utc = datetime.now(UTC)
        rec_time = payload.recorded_at
        if rec_time.tzinfo is None:
            rec_time = rec_time.replace(tzinfo=UTC)

        # Reject coordinates older than 5 minutes (stale telemetry)
        age_seconds = (now_utc - rec_time).total_seconds()
        if age_seconds > 300.0:
            raise BadRequestException(
                f"Location coordinates timestamp is stale ({int(age_seconds)} seconds old; max allowed 300s).",
                code=AppErrorCode.STALE_COORDINATES,
            )

        # Reject future timestamps (clock skew > 60s)
        if age_seconds < -60.0:
            raise BadRequestException(
                "Location coordinates timestamp cannot be in the future (clock skew detected).",
                code=AppErrorCode.FUTURE_TIMESTAMP,
            )

        # 7. Duplicate update detection
        last_loc_stmt = (
            select(ResponderLocation)
            .where(ResponderLocation.responder_profile_id == profile.id)
            .order_by(ResponderLocation.recorded_at.desc())
            .limit(1)
        )
        last_loc = (await db.execute(last_loc_stmt)).scalar_one_or_none()
        if last_loc:
            last_rec = last_loc.recorded_at
            if last_rec.tzinfo is None:
                last_rec = last_rec.replace(tzinfo=UTC)

            # Detect identical timestamp or zero-movement spam within same second
            if (
                abs((rec_time - last_rec).total_seconds()) < 0.5
                and math.isclose(float(last_loc.latitude), payload.latitude, abs_tol=1e-6)
                and math.isclose(float(last_loc.longitude), payload.longitude, abs_tol=1e-6)
            ):
                raise ConflictException(
                    "Duplicate location telemetry update detected. Replay or identical timestamp rejected.",
                    code=AppErrorCode.DUPLICATE_LOCATION_UPDATE,
                )

        # 8. Record ephemeral telemetry
        loc = ResponderLocation(
            responder_profile_id=profile.id,
            incident_id=payload.incident_id,
            duty_session_id=duty_session.id,
            latitude=payload.latitude,
            longitude=payload.longitude,
            geom=(payload.longitude, payload.latitude),
            accuracy_meters=payload.accuracy_meters,
            speed_kmh=payload.speed_kmh,
            bearing_degrees=payload.bearing_degrees,
            recorded_at=rec_time,
        )
        db.add(loc)

        duty_session.last_location_at = rec_time
        await db.commit()
        await db.refresh(loc)
        loc.organization_id = duty_session.organization_id  # type: ignore[attr-defined]
        return loc

    @classmethod
    async def get_responder_location(
        cls,
        responder_profile_id: uuid.UUID,
        caller: AuthenticatedUser,
        db: AsyncSession,
        ip_address: str = "127.0.0.1",
    ) -> ResponderLocationResponse:
        """Retrieves the latest verified location with multi-tenant guard and audit logging."""
        # 1. Retrieve responder profile
        prof_stmt = select(ResponderProfile).where(ResponderProfile.id == responder_profile_id)
        profile = (await db.execute(prof_stmt)).scalar_one_or_none()
        if not profile:
            raise NotFoundException(
                f"Responder profile '{responder_profile_id}' not found.",
                code=AppErrorCode.NOT_FOUND,
            )

        # 2. Multi-tenant Organization Access Guard
        # Responders can view their own location.
        # System Admin can view any location.
        # Dispatchers / Supervisors can only view responders belonging to their organization.
        is_self = caller.user_id == profile.user_id
        if not is_self and not caller.is_system_admin:
            # Find organization of this responder's active duty or membership
            duty_stmt = (
                select(DutySession.organization_id)
                .where(DutySession.responder_profile_id == profile.id)
                .order_by(DutySession.started_at.desc())
                .limit(1)
            )
            org_id = (await db.execute(duty_stmt)).scalar_one_or_none()

            if not org_id:
                # Check user organization membership
                member_stmt = (
                    select(OrganizationMember.organization_id)
                    .where(
                        OrganizationMember.user_id == profile.user_id,
                        OrganizationMember.is_active.is_(True),
                    )
                    .limit(1)
                )
                org_id = (await db.execute(member_stmt)).scalar_one_or_none()

            if org_id:
                # Check if caller is member of this same organization
                caller_org_stmt = select(OrganizationMember).where(
                    OrganizationMember.organization_id == org_id,
                    OrganizationMember.user_id == caller.user_id,
                    OrganizationMember.is_active.is_(True),
                )
                caller_membership = (await db.execute(caller_org_stmt)).scalar_one_or_none()
                if not caller_membership:
                    raise ForbiddenException(
                        "Cross-organization access denied: You cannot view location coordinates of responders outside your organization.",
                        code=AppErrorCode.CROSS_TENANT_ACCESS_DENIED,
                    )
            else:
                raise ForbiddenException(
                    "Cross-organization access denied: Responder is not affiliated with your organization.",
                    code=AppErrorCode.CROSS_TENANT_ACCESS_DENIED,
                )

        # 3. Access Auditing
        audit = AuditLog(
            actor_user_id=caller.user_id,
            actor_role=caller.roles[0] if caller.roles else "viewer",
            action="responder_location:view",
            resource_type="responder_location",
            resource_id=str(responder_profile_id),
            correlation_id=f"loc-view-{responder_profile_id}",
            ip_address_hash=ip_address,
        )
        db.add(audit)
        await db.commit()

        # 4. Retrieve latest location
        loc_stmt = (
            select(ResponderLocation)
            .where(ResponderLocation.responder_profile_id == responder_profile_id)
            .order_by(ResponderLocation.recorded_at.desc())
            .limit(1)
        )
        loc = (await db.execute(loc_stmt)).scalar_one_or_none()
        if not loc:
            raise NotFoundException(
                "No location records found for this responder.",
                code=AppErrorCode.NOT_FOUND,
            )

        # 5. Evaluate Freshness (No false live status!)
        now_utc = datetime.now(UTC)
        rec_time = loc.recorded_at
        if rec_time.tzinfo is None:
            rec_time = rec_time.replace(tzinfo=UTC)

        age_seconds = max(0.0, (now_utc - rec_time).total_seconds())

        if not profile.is_on_duty:
            freshness = LocationFreshness.OFFLINE
            is_live = False
        elif age_seconds <= LIVE_THRESHOLD_SECONDS:
            freshness = LocationFreshness.LIVE
            is_live = True
        elif age_seconds <= STALE_THRESHOLD_SECONDS:
            freshness = LocationFreshness.STALE
            is_live = False
        else:
            freshness = LocationFreshness.OFFLINE
            is_live = False

        return ResponderLocationResponse(
            responder_profile_id=profile.id,
            organization_id=loc.duty_session_id,
            latitude=float(loc.latitude),
            longitude=float(loc.longitude),
            accuracy_meters=float(loc.accuracy_meters) if loc.accuracy_meters else None,
            speed_kmh=float(loc.speed_kmh) if loc.speed_kmh else None,
            bearing_degrees=float(loc.bearing_degrees) if loc.bearing_degrees else None,
            recorded_at=rec_time,
            age_seconds=round(age_seconds, 1),
            is_live=is_live,
            freshness_status=freshness,
            incident_id=loc.incident_id,
            duty_session_id=loc.duty_session_id,
        )

    @classmethod
    async def purge_expired_telemetry(
        cls,
        db: AsyncSession,
        retention_hours: int = 24,
    ) -> int:
        """Purges ephemeral location records older than statutory retention hours (Jordan PDPL)."""
        now_utc = datetime.now(UTC)
        cutoff_time = now_utc - timedelta(hours=retention_hours)

        del_stmt = delete(ResponderLocation).where(ResponderLocation.recorded_at < cutoff_time)
        result = await db.execute(del_stmt)
        deleted_count = getattr(result, "rowcount", 0) or 0

        # Update data retention tracking record
        retention_stmt = select(DataRetentionRecord).where(
            DataRetentionRecord.table_name == "responder_locations"
        )
        record = (await db.execute(retention_stmt)).scalar_one_or_none()
        if record:
            record.last_purged_at = now_utc
            record.records_purged_count += deleted_count
        else:
            new_rec = DataRetentionRecord(
                table_name="responder_locations",
                retention_period_days=1,
                last_purged_at=now_utc,
                records_purged_count=deleted_count,
                purge_status="ACTIVE",
            )
            db.add(new_rec)

        await db.commit()
        return deleted_count

    @classmethod
    async def get_location_history(
        cls,
        responder_profile_id: uuid.UUID,
        caller: AuthenticatedUser,
        db: AsyncSession,
        ip_address: str = "127.0.0.1",
        limit: int = 50,
    ) -> list[ResponderLocationResponse]:
        """Retrieves historical location coordinates for a responder with multi-tenant access control."""
        prof_stmt = select(ResponderProfile).where(ResponderProfile.id == responder_profile_id)
        profile = (await db.execute(prof_stmt)).scalar_one_or_none()
        if not profile:
            raise NotFoundException(
                f"Responder profile '{responder_profile_id}' not found.",
                code=AppErrorCode.NOT_FOUND,
            )

        # Access guard: only self, same-org admin/dispatcher, or system_admin
        is_self = caller.user_id == profile.user_id
        if not is_self and not caller.is_system_admin:
            duty_stmt = (
                select(DutySession.organization_id)
                .where(DutySession.responder_profile_id == profile.id)
                .order_by(DutySession.started_at.desc())
                .limit(1)
            )
            org_id = (await db.execute(duty_stmt)).scalar_one_or_none()

            if not org_id:
                member_stmt = (
                    select(OrganizationMember.organization_id)
                    .where(
                        OrganizationMember.user_id == profile.user_id,
                        OrganizationMember.is_active.is_(True),
                    )
                    .limit(1)
                )
                org_id = (await db.execute(member_stmt)).scalar_one_or_none()

            if org_id:
                caller_org_stmt = select(OrganizationMember).where(
                    OrganizationMember.organization_id == org_id,
                    OrganizationMember.user_id == caller.user_id,
                    OrganizationMember.is_active.is_(True),
                )
                caller_membership = (await db.execute(caller_org_stmt)).scalar_one_or_none()
                if not caller_membership:
                    raise ForbiddenException(
                        "Cross-organization access denied: You cannot view location history of responders outside your organization.",
                        code=AppErrorCode.CROSS_TENANT_ACCESS_DENIED,
                    )
            else:
                raise ForbiddenException(
                    "Unauthorized: Caller is not authorized to retrieve location history for this responder.",
                    code=AppErrorCode.CROSS_TENANT_ACCESS_DENIED,
                )

        stmt = (
            select(ResponderLocation)
            .where(ResponderLocation.responder_profile_id == responder_profile_id)
            .order_by(ResponderLocation.recorded_at.desc())
            .limit(limit)
        )
        locations = (await db.execute(stmt)).scalars().all()

        # Access audit
        audit = AuditLog(
            actor_user_id=caller.user_id,
            actor_role=caller.roles[0] if caller.roles else "viewer",
            action="responder_location:history_view",
            resource_type="responder_location",
            resource_id=str(responder_profile_id),
            correlation_id=f"loc-hist-{responder_profile_id}",
            ip_address_hash=ip_address,
        )
        db.add(audit)
        await db.commit()

        results = []
        for loc in locations:
            results.append(
                ResponderLocationResponse(
                    responder_profile_id=loc.responder_profile_id,
                    latitude=float(loc.latitude),
                    longitude=float(loc.longitude),
                    accuracy_meters=float(loc.accuracy_meters) if loc.accuracy_meters else None,
                    speed_kmh=float(loc.speed_kmh) if loc.speed_kmh else None,
                    bearing_degrees=float(loc.bearing_degrees) if loc.bearing_degrees else None,
                    recorded_at=loc.recorded_at,
                    is_live=False,
                    freshness_status=LocationFreshness.OFFLINE,
                    age_seconds=0.0,
                    incident_id=loc.incident_id,
                    duty_session_id=loc.duty_session_id,
                )
            )
        return results
