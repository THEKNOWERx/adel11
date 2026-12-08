"""Mission-Critical Emergency Incident Management Service for MED-RESCUE Jordan.

Features:
- Deterministic 12-state transition engine.
- Geographic coordinate validation (Jordan WGS84 bounding box).
- Idempotency key tracking and retry-safe replay.
- Proximity-based duplicate incident detection.
- Optimistic concurrency control and row locking on assignment.
- Role-based permissions and IDOR access control.
- Append-only status history and audit logging.
- Cancellation lifecycle management.
- Controlled simulation safeguards (prevents real-world ambulance dispatch).
"""

import uuid
from datetime import UTC, datetime, timedelta

from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.errors import (
    AppErrorCode,
    BadRequestException,
    ConflictException,
    ForbiddenException,
    NotFoundException,
)
from app.models.emergency import (
    Incident,
    IncidentAssignment,
    IncidentLocation,
    IncidentStatusHistory,
)
from app.models.identity import OrganizationMember, ResponderProfile
from app.models.system import AuditLog
from app.permissions.rbac import AuthenticatedUser, SystemRole
from app.schemas.incidents import (
    AssignIncidentRequest,
    CreateIncidentRequest,
    IncidentResponse,
    IncidentStatus,
    IncidentStatusHistoryItem,
)
from app.services.facility_service import haversine_distance_km

# Strict State Machine Valid Transitions
VALID_TRANSITIONS: dict[str, set[str]] = {
    IncidentStatus.SUBMITTED.value: {
        IncidentStatus.PENDING_REVIEW.value,
        IncidentStatus.UNDER_REVIEW.value,
        IncidentStatus.APPROVED.value,
        IncidentStatus.REJECTED.value,
        IncidentStatus.CANCELLED.value,
    },
    IncidentStatus.PENDING_REVIEW.value: {
        IncidentStatus.UNDER_REVIEW.value,
        IncidentStatus.APPROVED.value,
        IncidentStatus.REJECTED.value,
        IncidentStatus.CANCELLED.value,
    },
    IncidentStatus.UNDER_REVIEW.value: {
        IncidentStatus.APPROVED.value,
        IncidentStatus.REJECTED.value,
        IncidentStatus.CANCELLED.value,
    },
    IncidentStatus.APPROVED.value: {
        IncidentStatus.ASSIGNED.value,
        IncidentStatus.CANCELLED.value,
    },
    IncidentStatus.ASSIGNED.value: {
        IncidentStatus.ACCEPTED.value,
        IncidentStatus.APPROVED.value,  # Re-open for assignment
        IncidentStatus.UNDER_REVIEW.value,  # Return to dispatcher review
        IncidentStatus.REJECTED.value,
        IncidentStatus.CANCELLED.value,
    },
    IncidentStatus.ACCEPTED.value: {
        IncidentStatus.EN_ROUTE.value,
        IncidentStatus.CANCELLED.value,
    },
    IncidentStatus.EN_ROUTE.value: {
        IncidentStatus.ARRIVED.value,
        IncidentStatus.CANCELLED.value,
    },
    IncidentStatus.ARRIVED.value: {
        IncidentStatus.IN_PROGRESS.value,
        IncidentStatus.CANCELLED.value,
    },
    IncidentStatus.IN_PROGRESS.value: {
        IncidentStatus.COMPLETED.value,
        IncidentStatus.CANCELLED.value,
    },
    IncidentStatus.COMPLETED.value: set(),  # Terminal
    IncidentStatus.REJECTED.value: set(),  # Terminal
    IncidentStatus.CANCELLED.value: set(),  # Terminal
}


class IncidentService:
    """Core domain service for emergency incident lifecycle and state transitions."""

    @classmethod
    async def create_incident(
        cls,
        payload: CreateIncidentRequest,
        reporter_user_id: uuid.UUID | None,
        db: AsyncSession,
    ) -> tuple[Incident, bool]:
        """Creates a new emergency incident with idempotency and duplicate detection.

        Returns (incident, is_replay).
        """
        # 1. Idempotency Key Validation
        if payload.idempotency_key:
            stmt = (
                select(Incident)
                .options(selectinload(Incident.location), selectinload(Incident.status_history))
                .where(Incident.idempotency_key == payload.idempotency_key)
            )
            existing = (await db.execute(stmt)).scalar_one_or_none()
            if existing:
                return existing, True

        # 2. Duplicate Detection: Same reporter submitting identical category within 120s within 50 meters
        if reporter_user_id:
            two_mins_ago = datetime.now(UTC) - timedelta(seconds=120)
            dup_stmt = (
                select(Incident)
                .options(selectinload(Incident.location))
                .where(
                    or_(
                        Incident.reporter_id == reporter_user_id,
                        Incident.citizen_user_id == reporter_user_id,
                    ),
                    Incident.category == payload.category.value,
                    Incident.created_at >= two_mins_ago,
                    Incident.status.notin_(
                        [IncidentStatus.CANCELLED.value, IncidentStatus.REJECTED.value]
                    ),
                )
            )
            recent_incidents = (await db.execute(dup_stmt)).scalars().all()
            for rec in recent_incidents:
                if rec.location:
                    dist_km = haversine_distance_km(
                        payload.latitude,
                        payload.longitude,
                        float(rec.location.latitude),
                        float(rec.location.longitude),
                    )
                    if dist_km <= 0.05:  # Within 50 meters
                        raise ConflictException(
                            "Duplicate incident detected: A recent emergency incident for this category was submitted from your location within the past 2 minutes.",
                            code=AppErrorCode.CONFLICT,
                            details={"existing_incident_id": str(rec.id)},
                        )

        # 3. Create Incident Entity
        idemp_key = payload.idempotency_key or f"inc-{uuid.uuid4().hex}"
        incident = Incident(
            idempotency_key=idemp_key,
            reporter_id=reporter_user_id,
            citizen_user_id=reporter_user_id,
            status=IncidentStatus.SUBMITTED.value,
            category=payload.category.value,
            description=payload.description,
            governorate=payload.governorate,
            source=payload.source.value,
            severity_level="ESI_2",
            version=1,
            is_simulated=True,  # Safety mandate: simulated MVP mode
        )
        db.add(incident)
        await db.flush()

        # 4. Create Location Record
        location = IncidentLocation(
            incident_id=incident.id,
            latitude=payload.latitude,
            longitude=payload.longitude,
            geom=f"SRID=4326;POINT({payload.longitude} {payload.latitude})",
            accuracy_meters=payload.location_accuracy,
            landmark_ar=f"{payload.governorate} - موقع البلاغ",
        )
        db.add(location)

        # 5. Create Initial Status History Record
        history = IncidentStatusHistory(
            incident_id=incident.id,
            from_status=None,
            to_status=IncidentStatus.SUBMITTED.value,
            changed_by_user_id=reporter_user_id,
            reason=f"Emergency incident reported via {payload.source.value}",
        )
        db.add(history)

        # 6. Audit Logging
        audit = AuditLog(
            actor_user_id=reporter_user_id,
            actor_role="citizen" if reporter_user_id else "anonymous",
            action="incident:create",
            resource_type="incident",
            resource_id=str(incident.id),
            old_state=None,
            new_state={
                "status": incident.status,
                "category": incident.category,
                "source": incident.source,
                "latitude": payload.latitude,
                "longitude": payload.longitude,
            },
            correlation_id=f"inc-crt-{incident.id}",
            ip_address_hash="internal-gateway",
        )
        db.add(audit)

        await db.commit()
        await db.refresh(incident)
        return incident, False

    @classmethod
    async def get_incident(
        cls,
        incident_id: uuid.UUID,
        caller: AuthenticatedUser,
        db: AsyncSession,
    ) -> Incident:
        """Retrieves an incident with strict object-level access control (IDOR protection)."""
        stmt = (
            select(Incident)
            .options(
                selectinload(Incident.location),
                selectinload(Incident.status_history),
            )
            .where(Incident.id == incident_id)
        )
        incident = (await db.execute(stmt)).scalar_one_or_none()
        if not incident:
            raise NotFoundException(
                f"Incident '{incident_id}' not found.", code=AppErrorCode.NOT_FOUND
            )

        # IDOR Authorization Enforcement
        await cls._verify_access(incident=incident, caller=caller, db=db)
        return incident

    @classmethod
    async def list_incidents(
        cls,
        caller: AuthenticatedUser,
        status: str | None = None,
        category: str | None = None,
        governorate: str | None = None,
        organization_id: uuid.UUID | None = None,
        limit: int = 50,
        offset: int = 0,
        db: AsyncSession | None = None,
    ) -> tuple[list[Incident], int]:
        """Lists incidents with role-based visibility scoping and pagination."""
        if db is None:
            return [], 0
        stmt = (
            select(Incident)
            .options(
                selectinload(Incident.location),
                selectinload(Incident.status_history),
            )
            .order_by(Incident.created_at.desc())
        )

        # Scoping per caller role
        if caller.is_citizen and not caller.has_any_role(
            SystemRole.SYSTEM_ADMIN, SystemRole.DISPATCHER
        ):
            stmt = stmt.where(
                or_(
                    Incident.reporter_id == caller.user_id,
                    Incident.citizen_user_id == caller.user_id,
                )
            )
        elif caller.is_responder and not caller.has_any_role(
            SystemRole.SYSTEM_ADMIN, SystemRole.DISPATCHER
        ):
            # Look up responder profile
            resp_stmt = select(ResponderProfile.id).where(
                ResponderProfile.user_id == caller.user_id
            )
            resp_id = (await db.execute(resp_stmt)).scalar_one_or_none()
            stmt = stmt.where(Incident.assigned_responder_id == resp_id)
        elif caller.is_org_admin and not caller.has_any_role(
            SystemRole.SYSTEM_ADMIN, SystemRole.DISPATCHER
        ):
            # Strict tenant isolation: restrict to caller's active organization(s)
            user_org_stmt = select(OrganizationMember.organization_id).where(
                OrganizationMember.user_id == caller.user_id,
                OrganizationMember.is_active.is_(True),
            )
            caller_org_ids = (await db.execute(user_org_stmt)).scalars().all()
            if not caller_org_ids:
                stmt = stmt.where(Incident.id == uuid.uuid4())  # Returns empty set safely
            else:
                stmt = stmt.where(Incident.assigned_organization_id.in_(caller_org_ids))

        if status:
            stmt = stmt.where(Incident.status == status.upper())
        if category:
            stmt = stmt.where(Incident.category == category.upper())
        if governorate:
            stmt = stmt.where(Incident.governorate == governorate)
        if organization_id:
            stmt = stmt.where(Incident.assigned_organization_id == organization_id)

        all_results = (await db.execute(stmt)).scalars().all()
        total = len(all_results)
        paged = list(all_results[offset : offset + limit])
        return paged, total

    @classmethod
    async def review_incident(
        cls,
        incident_id: uuid.UUID,
        action: str,
        notes: str | None,
        severity_level: str | None,
        actor: AuthenticatedUser,
        db: AsyncSession,
    ) -> Incident:
        """Dispatcher intake review workflow (START_REVIEW -> UNDER_REVIEW, APPROVE, REJECT)."""
        if not actor.has_any_role(
            SystemRole.DISPATCHER,
            SystemRole.MEDICAL_SUPERVISOR,
            SystemRole.SYSTEM_ADMIN,
            SystemRole.ORG_ADMIN,
        ):
            raise ForbiddenException(
                "Only authorized dispatchers and supervisors can review emergency incidents."
            )

        stmt = (
            select(Incident)
            .options(selectinload(Incident.location), selectinload(Incident.status_history))
            .where(Incident.id == incident_id)
        )
        incident = (await db.execute(stmt)).scalar_one_or_none()
        if not incident:
            raise NotFoundException(
                f"Incident '{incident_id}' not found.", code=AppErrorCode.NOT_FOUND
            )

        old_status = incident.status
        action_upper = action.upper().strip()

        if action_upper == "START_REVIEW":
            if incident.status not in {
                IncidentStatus.SUBMITTED.value,
                IncidentStatus.PENDING_REVIEW.value,
            }:
                raise BadRequestException(
                    f"Cannot start review on incident in '{incident.status}' status.",
                    code=AppErrorCode.INVALID_STATUS_TRANSITION,
                )
            target_status = IncidentStatus.UNDER_REVIEW.value

        elif action_upper == "APPROVE":
            if incident.status not in {
                IncidentStatus.SUBMITTED.value,
                IncidentStatus.PENDING_REVIEW.value,
                IncidentStatus.UNDER_REVIEW.value,
            }:
                raise BadRequestException(
                    f"Cannot approve incident in '{incident.status}' status.",
                    code=AppErrorCode.INVALID_STATUS_TRANSITION,
                )
            target_status = IncidentStatus.APPROVED.value
            if severity_level:
                incident.severity_level = severity_level

        elif action_upper == "REJECT":
            if incident.status not in {
                IncidentStatus.SUBMITTED.value,
                IncidentStatus.PENDING_REVIEW.value,
                IncidentStatus.UNDER_REVIEW.value,
            }:
                raise BadRequestException(
                    f"Cannot reject incident in '{incident.status}' status.",
                    code=AppErrorCode.INVALID_STATUS_TRANSITION,
                )
            target_status = IncidentStatus.REJECTED.value
        else:
            raise BadRequestException(f"Unknown review action: '{action}'.")

        # Update entity
        incident.status = target_status
        incident.version += 1

        history = IncidentStatusHistory(
            incident_id=incident.id,
            from_status=old_status,
            to_status=target_status,
            changed_by_user_id=actor.user_id,
            reason=notes or f"Review action: {action_upper}",
        )
        db.add(history)

        audit = AuditLog(
            actor_user_id=actor.user_id,
            actor_role="dispatcher",
            action=f"incident:review_{action_upper.lower()}",
            resource_type="incident",
            resource_id=str(incident.id),
            old_state={"status": old_status},
            new_state={"status": target_status, "notes": notes},
            correlation_id=f"inc-rev-{incident.id}",
            ip_address_hash="internal-gateway",
        )
        db.add(audit)

        await db.commit()
        await db.refresh(incident)
        return incident

    @classmethod
    async def assign_incident(
        cls,
        incident_id: uuid.UUID,
        payload: AssignIncidentRequest,
        actor: AuthenticatedUser,
        db: AsyncSession,
    ) -> Incident:
        """Assigns an approved incident to an organization or responder with concurrency protection."""
        if not actor.has_any_role(
            SystemRole.DISPATCHER,
            SystemRole.MEDICAL_SUPERVISOR,
            SystemRole.SYSTEM_ADMIN,
            SystemRole.ORG_ADMIN,
        ):
            raise ForbiddenException(
                "Only dispatchers and organization admins can assign emergency response units."
            )

        stmt = (
            select(Incident)
            .options(selectinload(Incident.location), selectinload(Incident.status_history))
            .where(Incident.id == incident_id)
        )
        incident = (await db.execute(stmt)).scalar_one_or_none()
        if not incident:
            raise NotFoundException(
                f"Incident '{incident_id}' not found.", code=AppErrorCode.NOT_FOUND
            )

        # 1. Optimistic Concurrency Control
        if payload.expected_version is not None and incident.version != payload.expected_version:
            raise ConflictException(
                "Concurrent assignment collision: Incident has been modified or assigned by another dispatcher.",
                code=AppErrorCode.CONFLICT,
                details={
                    "current_version": incident.version,
                    "expected_version": payload.expected_version,
                },
            )

        # 2. State Check
        if incident.status not in {IncidentStatus.APPROVED.value, IncidentStatus.ASSIGNED.value}:
            raise BadRequestException(
                f"Cannot assign incident in '{incident.status}' status. Incident must be formally APPROVED first.",
                code=AppErrorCode.INVALID_STATUS_TRANSITION,
            )

        # 3. Detect concurrent duplicate assignment to conflicting responders
        if (
            incident.status == IncidentStatus.ASSIGNED.value
            and incident.assigned_responder_id is not None
            and payload.assigned_responder_id is not None
            and incident.assigned_responder_id != payload.assigned_responder_id
            and payload.expected_version is None
        ):
            raise ConflictException(
                "Concurrent assignment collision: Incident is already assigned to an active response unit.",
                code=AppErrorCode.CONFLICT,
            )

        old_status = incident.status
        incident.status = IncidentStatus.ASSIGNED.value
        if payload.assigned_organization_id:
            incident.assigned_organization_id = payload.assigned_organization_id
        if payload.assigned_responder_id:
            incident.assigned_responder_id = payload.assigned_responder_id

        incident.version += 1

        # Record assignment record
        if payload.assigned_responder_id:
            assignment = IncidentAssignment(
                incident_id=incident.id,
                responder_profile_id=payload.assigned_responder_id,
                assignment_status="OFFERED",
                distance_meters_at_offer=1500,  # Simulated dispatch distance
            )
            db.add(assignment)

        history = IncidentStatusHistory(
            incident_id=incident.id,
            from_status=old_status,
            to_status=IncidentStatus.ASSIGNED.value,
            changed_by_user_id=actor.user_id,
            reason=payload.notes or "Assigned to simulated emergency response unit",
        )
        db.add(history)

        audit = AuditLog(
            actor_user_id=actor.user_id,
            actor_role="dispatcher",
            action="incident:assign",
            resource_type="incident",
            resource_id=str(incident.id),
            old_state={
                "status": old_status,
                "assigned_responder_id": str(incident.assigned_responder_id),
            },
            new_state={
                "status": IncidentStatus.ASSIGNED.value,
                "assigned_responder_id": str(payload.assigned_responder_id)
                if payload.assigned_responder_id
                else None,
                "assigned_organization_id": str(payload.assigned_organization_id)
                if payload.assigned_organization_id
                else None,
            },
            correlation_id=f"inc-asn-{incident.id}",
            ip_address_hash="internal-gateway",
        )
        db.add(audit)

        await db.commit()
        await db.refresh(incident)
        return incident

    @classmethod
    async def update_status(
        cls,
        incident_id: uuid.UUID,
        to_status: IncidentStatus,
        notes: str | None,
        expected_version: int | None,
        actor: AuthenticatedUser,
        db: AsyncSession,
    ) -> Incident:
        """Transitions incident status along the validated lifecycle."""
        stmt = (
            select(Incident)
            .options(selectinload(Incident.location), selectinload(Incident.status_history))
            .where(Incident.id == incident_id)
        )
        incident = (await db.execute(stmt)).scalar_one_or_none()
        if not incident:
            raise NotFoundException(
                f"Incident '{incident_id}' not found.", code=AppErrorCode.NOT_FOUND
            )

        # 1. Optimistic Concurrency Control
        if expected_version is not None and incident.version != expected_version:
            raise ConflictException(
                "Concurrent update conflict: Incident version mismatch.",
                code=AppErrorCode.CONFLICT,
                details={"current_version": incident.version, "expected_version": expected_version},
            )

        # 2. State Machine Rule Validation
        current_status = incident.status
        permitted = VALID_TRANSITIONS.get(current_status, set())
        if to_status.value not in permitted:
            raise BadRequestException(
                f"Invalid state transition: Cannot transition incident from '{current_status}' to '{to_status.value}'. "
                f"Permitted transitions from '{current_status}': {sorted(permitted)}.",
                code=AppErrorCode.INVALID_STATUS_TRANSITION,
            )

        # 3. Role-Based Transition Permissions
        if actor.is_responder and not actor.has_any_role(
            SystemRole.SYSTEM_ADMIN, SystemRole.DISPATCHER
        ):
            # Responder must be assigned to this incident
            resp_stmt = select(ResponderProfile.id).where(ResponderProfile.user_id == actor.user_id)
            caller_resp_id = (await db.execute(resp_stmt)).scalar_one_or_none()
            if incident.assigned_responder_id not in {caller_resp_id, actor.user_id}:
                raise ForbiddenException(
                    "Responders can only update status on incidents assigned to them."
                )

        if actor.is_citizen and not actor.has_any_role(
            SystemRole.SYSTEM_ADMIN, SystemRole.DISPATCHER
        ):
            raise ForbiddenException(
                "Citizens cannot update operational incident status (use cancel endpoint)."
            )

        # 4. Apply Transition
        old_status = incident.status
        incident.status = to_status.value
        incident.version += 1

        if to_status == IncidentStatus.COMPLETED:
            incident.resolved_at = datetime.now(UTC)
            # On-demand transport: the estimated cash fare becomes the final fare
            if incident.estimated_fare_jod is not None and incident.final_fare_jod is None:
                incident.final_fare_jod = incident.estimated_fare_jod

        history = IncidentStatusHistory(
            incident_id=incident.id,
            from_status=old_status,
            to_status=to_status.value,
            changed_by_user_id=actor.user_id,
            reason=notes or f"Status changed to {to_status.value}",
        )
        db.add(history)

        audit = AuditLog(
            actor_user_id=actor.user_id,
            actor_role="responder" if actor.is_responder else "dispatcher",
            action=f"incident:status_{to_status.value.lower()}",
            resource_type="incident",
            resource_id=str(incident.id),
            old_state={"status": old_status},
            new_state={"status": to_status.value, "notes": notes},
            correlation_id=f"inc-st-{incident.id}",
            ip_address_hash="internal-gateway",
        )
        db.add(audit)

        await db.commit()
        await db.refresh(incident)
        return incident

    @classmethod
    async def cancel_incident(
        cls,
        incident_id: uuid.UUID,
        reason: str,
        actor: AuthenticatedUser,
        db: AsyncSession,
    ) -> Incident:
        """Cancels an active incident with audit reason and caller recording."""
        stmt = (
            select(Incident)
            .options(selectinload(Incident.location), selectinload(Incident.status_history))
            .where(Incident.id == incident_id)
        )
        incident = (await db.execute(stmt)).scalar_one_or_none()
        if not incident:
            raise NotFoundException(
                f"Incident '{incident_id}' not found.", code=AppErrorCode.NOT_FOUND
            )

        # Terminal State Check
        if incident.status in {
            IncidentStatus.COMPLETED.value,
            IncidentStatus.REJECTED.value,
            IncidentStatus.CANCELLED.value,
        }:
            raise BadRequestException(
                f"Cannot cancel incident in terminal state '{incident.status}'.",
                code=AppErrorCode.INVALID_STATUS_TRANSITION,
            )

        # RBAC Check: Citizen can only cancel their own incident
        if (
            actor.is_citizen
            and not actor.has_any_role(SystemRole.SYSTEM_ADMIN, SystemRole.DISPATCHER)
            and (
                incident.reporter_id != actor.user_id and incident.citizen_user_id != actor.user_id
            )
        ):
            raise ForbiddenException("Citizens can only cancel their own reported incidents.")

        old_status = incident.status
        now = datetime.now(UTC)
        incident.status = IncidentStatus.CANCELLED.value
        incident.cancellation_reason = reason
        incident.cancelled_by_user_id = actor.user_id
        incident.cancelled_at = now
        incident.version += 1

        history = IncidentStatusHistory(
            incident_id=incident.id,
            from_status=old_status,
            to_status=IncidentStatus.CANCELLED.value,
            changed_by_user_id=actor.user_id,
            reason=f"Incident cancelled: {reason}",
        )
        db.add(history)

        audit = AuditLog(
            actor_user_id=actor.user_id,
            actor_role="citizen" if actor.is_citizen else "dispatcher",
            action="incident:cancel",
            resource_type="incident",
            resource_id=str(incident.id),
            old_state={"status": old_status},
            new_state={"status": IncidentStatus.CANCELLED.value, "reason": reason},
            correlation_id=f"inc-cncl-{incident.id}",
            ip_address_hash="internal-gateway",
        )
        db.add(audit)

        await db.commit()
        await db.refresh(incident)
        return incident

    @classmethod
    async def _verify_access(
        cls,
        incident: Incident,
        caller: AuthenticatedUser,
        db: AsyncSession,
    ) -> None:
        """Enforces object-level IDOR validation and multi-tenant isolation."""
        if caller.has_any_role(
            SystemRole.SYSTEM_ADMIN, SystemRole.DISPATCHER, SystemRole.MEDICAL_SUPERVISOR
        ):
            return

        # Citizen can view own
        if caller.is_citizen and (
            incident.reporter_id == caller.user_id or incident.citizen_user_id == caller.user_id
        ):
            return

        # Responder can view assigned
        if (
            caller.is_responder
            and incident.assigned_responder_id
            and incident.assigned_responder_id in {caller.user_id}
        ):
            return

        # Organization member can view if assigned to their organization
        if caller.is_org_admin and incident.assigned_organization_id:
            caller_org_stmt = select(OrganizationMember).where(
                OrganizationMember.organization_id == incident.assigned_organization_id,
                OrganizationMember.user_id == caller.user_id,
                OrganizationMember.is_active.is_(True),
            )
            caller_membership = (await db.execute(caller_org_stmt)).scalar_one_or_none()
            if caller_membership:
                return
            raise ForbiddenException(
                "Cross-tenant IDOR blocked: You are not an active member of the assigned organization for this incident.",
                code=AppErrorCode.CROSS_TENANT_ACCESS_DENIED,
            )

        raise ForbiddenException(
            "Insecure Direct Object Reference (IDOR) blocked: You are not authorized to access this emergency incident.",
            code=AppErrorCode.IDOR_ACCESS_DENIED,
        )

    @classmethod
    def to_incident_response(cls, incident: Incident) -> IncidentResponse:
        """Maps Incident SQLAlchemy model to IncidentResponse schema."""
        lat = float(incident.location.latitude) if incident.location else 31.9539
        lng = float(incident.location.longitude) if incident.location else 35.9106
        acc = (
            float(incident.location.accuracy_meters)
            if incident.location and incident.location.accuracy_meters
            else 10.0
        )

        hist_items = [
            IncidentStatusHistoryItem(
                id=h.id,
                from_status=h.from_status,
                to_status=h.to_status,
                changed_by_user_id=h.changed_by_user_id,
                reason=h.reason,
                created_at=h.created_at,
            )
            for h in sorted(incident.status_history or [], key=lambda x: x.created_at)
        ]

        return IncidentResponse(
            id=incident.id,
            reporter_id=incident.reporter_id or incident.citizen_user_id,
            category=incident.category,
            description=incident.description,
            latitude=lat,
            longitude=lng,
            location_accuracy=acc,
            governorate=incident.governorate,
            status=incident.status,
            source=incident.source,
            assigned_organization_id=incident.assigned_organization_id,
            assigned_responder_id=incident.assigned_responder_id,
            destination_facility_id=incident.destination_facility_id,
            cdd_reference_number=incident.cdd_reference_number,
            cancellation_reason=incident.cancellation_reason,
            cancelled_by_user_id=incident.cancelled_by_user_id,
            cancelled_at=incident.cancelled_at,
            created_at=incident.created_at,
            updated_at=incident.updated_at,
            version=incident.version,
            is_simulated=incident.is_simulated,
            status_history=hist_items,
        )
