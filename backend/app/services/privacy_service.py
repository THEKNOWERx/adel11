"""Privacy Governance, Consent Lifecycle, and Jordan PDPL Compliance Service."""

import json
import uuid
from datetime import UTC, datetime, timedelta
from typing import Any

from sqlalchemy import delete, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import AppErrorCode, BadRequestException, ForbiddenException, NotFoundException
from app.core.security import hash_token
from app.models.emergency import Incident
from app.models.identity import CitizenProfile, User
from app.models.privacy import ConsentRecord, DataRetentionRecord, PrivacyRequest
from app.models.system import AuditLog, DeviceSession
from app.permissions.rbac import AuthenticatedUser, SystemRole
from app.schemas.incidents import IncidentStatus
from app.schemas.privacy import (
    ConsentGrantRequest,
    ConsentWithdrawRequest,
    DataExportResponse,
    MedicalProfileResponse,
    MedicalProfileUpdateRequest,
    PrivacyRequestResponse,
    RetentionPurgeResponse,
)

VALID_CONSENT_PURPOSES = {
    "EMERGENCY_TELEMETRY",
    "NON_URGENT_HEALTH_PROFILE",
    "EMERGENCY_CONTACT_NOTIFY",
    "ANONYMIZED_QUALITY_METRICS",
}


class PrivacyService:
    """Manages Consent, Subject Rights (SAR / Erasure / Rectification), and Statutory Data Purges."""

    @classmethod
    async def grant_consent(
        cls,
        user_id: uuid.UUID,
        payload: ConsentGrantRequest,
        client_ip: str,
        db: AsyncSession,
    ) -> ConsentRecord:
        """Records explicit opt-in consent pursuant to Jordan PDPL Article 5."""
        if payload.purpose not in VALID_CONSENT_PURPOSES:
            raise BadRequestException(
                f"Invalid consent purpose '{payload.purpose}'. Allowed: {', '.join(sorted(VALID_CONSENT_PURPOSES))}",
                code=AppErrorCode.VALIDATION_ERROR,
            )

        now_utc = datetime.now(UTC)
        ip_hash = hash_token(client_ip)

        # Revoke any prior active consent for this purpose to maintain clean active state
        prior_stmt = select(ConsentRecord).where(
            ConsentRecord.user_id == user_id,
            ConsentRecord.consent_purpose == payload.purpose,
            ConsentRecord.is_granted.is_(True),
            ConsentRecord.revoked_at.is_(None),
        )
        priors = (await db.execute(prior_stmt)).scalars().all()
        for p in priors:
            p.is_granted = False
            p.revoked_at = now_utc

        # Insert fresh consent record
        consent = ConsentRecord(
            user_id=user_id,
            consent_purpose=payload.purpose,
            is_granted=True,
            granted_at=now_utc,
            ip_address_hash=ip_hash,
            user_agent=payload.user_agent,
        )
        db.add(consent)

        # Audit Trail
        audit = AuditLog(
            actor_user_id=user_id,
            actor_role=SystemRole.CITIZEN.value,
            action="privacy:consent_grant",
            resource_type="consent_record",
            resource_id=str(consent.id),
            new_state={"purpose": payload.purpose, "granted_at": now_utc.isoformat()},
            correlation_id=f"consent-grant-{uuid.uuid4().hex[:8]}",
            ip_address_hash=ip_hash,
            timestamp=now_utc,
        )
        db.add(audit)

        await db.commit()
        await db.refresh(consent)
        return consent

    @classmethod
    async def withdraw_consent(
        cls,
        user_id: uuid.UUID,
        payload: ConsentWithdrawRequest,
        client_ip: str,
        db: AsyncSession,
    ) -> PrivacyRequest:
        """Processes consent withdrawal pursuant to Jordan PDPL Article 5 & 8."""
        if payload.purpose not in VALID_CONSENT_PURPOSES:
            raise BadRequestException(
                f"Invalid consent purpose '{payload.purpose}'.",
                code=AppErrorCode.VALIDATION_ERROR,
            )

        now_utc = datetime.now(UTC)
        ip_hash = hash_token(client_ip)

        # Find active consent record
        stmt = select(ConsentRecord).where(
            ConsentRecord.user_id == user_id,
            ConsentRecord.consent_purpose == payload.purpose,
            ConsentRecord.is_granted.is_(True),
            ConsentRecord.revoked_at.is_(None),
        )
        active_consent = (await db.execute(stmt)).scalars().first()
        if active_consent:
            active_consent.is_granted = False
            active_consent.revoked_at = now_utc

        # Record formal PrivacyRequest for compliance tracking
        priv_req = PrivacyRequest(
            user_id=user_id,
            request_type="CONSENT_WITHDRAWAL",
            status="FULFILLED",
            requested_at=now_utc,
            completed_at=now_utc,
            fulfillment_notes=f"Consent for '{payload.purpose}' revoked upon data subject request. Reason: {payload.reason or 'User requested withdrawal'}",
        )
        db.add(priv_req)

        # Audit log
        audit = AuditLog(
            actor_user_id=user_id,
            actor_role=SystemRole.CITIZEN.value,
            action="privacy:consent_withdraw",
            resource_type="consent_record",
            resource_id=str(active_consent.id) if active_consent else "none",
            new_state={"purpose": payload.purpose, "revoked_at": now_utc.isoformat()},
            correlation_id=f"consent-withdraw-{uuid.uuid4().hex[:8]}",
            ip_address_hash=ip_hash,
            timestamp=now_utc,
        )
        db.add(audit)

        await db.commit()
        await db.refresh(priv_req)
        return priv_req

    @classmethod
    async def export_user_data(
        cls,
        caller: AuthenticatedUser,
        target_user_id: uuid.UUID,
        client_ip: str,
        db: AsyncSession,
    ) -> DataExportResponse:
        """Subject Access Request (SAR) fulfilling Jordan PDPL Article 7."""
        # Enforce IDOR protection: only user themselves or system_admin
        if caller.user_id != target_user_id and not caller.is_system_admin:
            raise ForbiddenException(
                "IDOR Access Denied: You cannot request data exports for other users.",
                code=AppErrorCode.IDOR_ACCESS_DENIED,
            )

        now_utc = datetime.now(UTC)

        # 1. Fetch User
        user = (
            await db.execute(select(User).where(User.id == target_user_id))
        ).scalar_one_or_none()
        if not user:
            raise NotFoundException(
                f"User '{target_user_id}' not found.", code=AppErrorCode.NOT_FOUND
            )

        # 2. Fetch Profile
        prof = (
            await db.execute(select(CitizenProfile).where(CitizenProfile.user_id == target_user_id))
        ).scalar_one_or_none()
        profile_data = None
        if prof:
            allergies = (
                json.loads(prof.known_allergies_encrypted) if prof.known_allergies_encrypted else []
            )
            profile_data = {
                "first_name": prof.first_name,
                "last_name": prof.last_name,
                "blood_type": prof.blood_type,
                "emergency_contact_name": prof.emergency_contact_name,
                "emergency_contact_phone": prof.emergency_contact_phone,
                "known_allergies": allergies,
            }

        # 3. Fetch Consents
        consents_stmt = select(ConsentRecord).where(ConsentRecord.user_id == target_user_id)
        all_consents = (await db.execute(consents_stmt)).scalars().all()
        active_purposes = [
            c.consent_purpose for c in all_consents if c.is_granted and not c.revoked_at
        ]
        history = [
            {
                "purpose": c.consent_purpose,
                "is_granted": c.is_granted,
                "granted_at": c.granted_at.isoformat(),
                "revoked_at": c.revoked_at.isoformat() if c.revoked_at else None,
            }
            for c in all_consents
        ]

        # 4. Count Active Sessions
        sess_stmt = select(DeviceSession).where(
            DeviceSession.user_id == target_user_id,
            DeviceSession.is_revoked.is_(False),
            DeviceSession.expires_at > now_utc,
        )
        sessions_count = len((await db.execute(sess_stmt)).scalars().all())

        # Record SAR in privacy_requests
        priv_req = PrivacyRequest(
            user_id=target_user_id,
            request_type="DATA_EXPORT",
            status="FULFILLED",
            requested_at=now_utc,
            completed_at=now_utc,
            fulfillment_notes="Subject Access Request package exported pursuant to Jordan PDPL Article 7.",
        )
        db.add(priv_req)

        # Audit log
        audit = AuditLog(
            actor_user_id=caller.user_id,
            actor_role=caller.roles[0] if caller.roles else "citizen",
            action="privacy:data_export",
            resource_type="user",
            resource_id=str(target_user_id),
            correlation_id=f"export-{uuid.uuid4().hex[:8]}",
            ip_address_hash=hash_token(client_ip),
            timestamp=now_utc,
        )
        db.add(audit)
        await db.commit()

        return DataExportResponse(
            user_id=user.id,
            phone=user.phone,
            is_verified=user.is_verified,
            created_at=user.created_at,
            profile=profile_data,
            active_consents=active_purposes,
            consent_history=history,
            active_device_sessions=sessions_count,
            exported_at=now_utc,
        )

    @classmethod
    async def get_medical_profile(
        cls,
        caller: AuthenticatedUser,
        target_user_id: uuid.UUID,
        db: AsyncSession,
    ) -> MedicalProfileResponse:
        """Retrieves non-urgent medical profile with strict IDOR prevention against other users."""
        if caller.user_id != target_user_id and not caller.is_system_admin:
            raise ForbiddenException(
                "IDOR Access Denied: You cannot view medical or health profile data of another citizen.",
                code=AppErrorCode.IDOR_ACCESS_DENIED,
            )

        prof = (
            await db.execute(select(CitizenProfile).where(CitizenProfile.user_id == target_user_id))
        ).scalar_one_or_none()
        if not prof:
            raise NotFoundException(
                f"Medical profile for user '{target_user_id}' does not exist.",
                code=AppErrorCode.NOT_FOUND,
            )

        allergies = (
            json.loads(prof.known_allergies_encrypted) if prof.known_allergies_encrypted else []
        )
        return MedicalProfileResponse(
            user_id=prof.user_id,
            first_name=prof.first_name,
            last_name=prof.last_name,
            blood_type=prof.blood_type,
            emergency_contact_phone=prof.emergency_contact_phone,
            emergency_contact_name=prof.emergency_contact_name,
            known_allergies=allergies,
            updated_at=prof.updated_at,
        )

    @classmethod
    async def update_medical_profile(
        cls,
        caller: AuthenticatedUser,
        target_user_id: uuid.UUID,
        payload: MedicalProfileUpdateRequest,
        client_ip: str,
        db: AsyncSession,
    ) -> MedicalProfileResponse:
        """Fulfills Right to Rectification (Data Correction) under Jordan PDPL Article 7."""
        if caller.user_id != target_user_id and not caller.is_system_admin:
            raise ForbiddenException(
                "IDOR Access Denied: You cannot update or correct medical profiles of other users.",
                code=AppErrorCode.IDOR_ACCESS_DENIED,
            )

        now_utc = datetime.now(UTC)
        prof = (
            await db.execute(select(CitizenProfile).where(CitizenProfile.user_id == target_user_id))
        ).scalar_one_or_none()

        old_state: dict[str, Any] = {}
        if not prof:
            # Create if not exists
            prof = CitizenProfile(
                user_id=target_user_id,
                first_name=payload.first_name or "Unknown",
                last_name=payload.last_name or "User",
            )
            db.add(prof)
        else:
            old_state = {
                "blood_type": prof.blood_type,
                "emergency_contact_name": prof.emergency_contact_name,
                "emergency_contact_phone": prof.emergency_contact_phone,
            }

        # Apply updates
        if payload.first_name is not None:
            prof.first_name = payload.first_name
        if payload.last_name is not None:
            prof.last_name = payload.last_name
        if payload.blood_type is not None:
            prof.blood_type = payload.blood_type
        if payload.emergency_contact_name is not None:
            prof.emergency_contact_name = payload.emergency_contact_name
        if payload.emergency_contact_phone is not None:
            prof.emergency_contact_phone = payload.emergency_contact_phone
        if payload.allergies is not None:
            prof.known_allergies_encrypted = json.dumps(payload.allergies)

        prof.updated_at = now_utc

        # Record Rectification in privacy_requests
        priv_req = PrivacyRequest(
            user_id=target_user_id,
            request_type="RECTIFICATION",
            status="FULFILLED",
            requested_at=now_utc,
            completed_at=now_utc,
            fulfillment_notes="Profile rectified by data subject under Jordan PDPL Article 7.",
        )
        db.add(priv_req)

        # Audit Log
        audit = AuditLog(
            actor_user_id=caller.user_id,
            actor_role=caller.roles[0] if caller.roles else "citizen",
            action="privacy:profile_rectification",
            resource_type="citizen_profile",
            resource_id=str(prof.id),
            old_state=old_state,
            new_state={
                "blood_type": prof.blood_type,
                "emergency_contact_name": prof.emergency_contact_name,
                "emergency_contact_phone": prof.emergency_contact_phone,
            },
            correlation_id=f"rectify-{uuid.uuid4().hex[:8]}",
            ip_address_hash=hash_token(client_ip),
            timestamp=now_utc,
        )
        db.add(audit)

        await db.commit()
        await db.refresh(prof)

        allergies = (
            json.loads(prof.known_allergies_encrypted) if prof.known_allergies_encrypted else []
        )
        return MedicalProfileResponse(
            user_id=prof.user_id,
            first_name=prof.first_name,
            last_name=prof.last_name,
            blood_type=prof.blood_type,
            emergency_contact_phone=prof.emergency_contact_phone,
            emergency_contact_name=prof.emergency_contact_name,
            known_allergies=allergies,
            updated_at=prof.updated_at,
        )

    @classmethod
    async def request_erasure(
        cls,
        caller: AuthenticatedUser,
        target_user_id: uuid.UUID,
        client_ip: str,
        db: AsyncSession,
    ) -> PrivacyRequestResponse:
        """Processes Right to Erasure request under Jordan PDPL Article 8.

        Verifies whether legal retention exceptions apply (e.g. active emergency incident under review/en route).
        """
        if caller.user_id != target_user_id and not caller.is_system_admin:
            raise ForbiddenException(
                "IDOR Access Denied: You cannot submit erasure requests for other users.",
                code=AppErrorCode.IDOR_ACCESS_DENIED,
            )

        now_utc = datetime.now(UTC)

        # Check for active, unresolved emergency incidents where user is reporter or patient
        active_incidents_stmt = select(Incident).where(
            (Incident.reporter_id == target_user_id) | (Incident.citizen_user_id == target_user_id),
            Incident.status.in_(
                [
                    IncidentStatus.SUBMITTED.value,
                    IncidentStatus.UNDER_REVIEW.value,
                    IncidentStatus.APPROVED.value,
                    IncidentStatus.ASSIGNED.value,
                    IncidentStatus.ACCEPTED.value,
                    IncidentStatus.EN_ROUTE.value,
                    IncidentStatus.ARRIVED.value,
                    IncidentStatus.IN_PROGRESS.value,
                ]
            ),
        )
        active_incidents = (await db.execute(active_incidents_stmt)).scalars().all()

        if active_incidents:
            # Legal override: active emergency response in progress (Jordan PDPL Article 5 & 8 vital interests)
            priv_req = PrivacyRequest(
                user_id=target_user_id,
                request_type="RIGHT_TO_ERASURE",
                status="REJECTED_LEGAL_OVERRIDE",
                requested_at=now_utc,
                completed_at=now_utc,
                fulfillment_notes=f"Immediate erasure prohibited: {len(active_incidents)} active emergency incident(s) currently being dispatched. Data retained under Jordan PDPL vital life-safety exception.",
            )
            db.add(priv_req)
            await db.commit()
            await db.refresh(priv_req)
            return PrivacyRequestResponse.model_validate(priv_req)

        # Eligible for erasure:
        # 1. Wipe non-urgent CitizenProfile
        await db.execute(delete(CitizenProfile).where(CitizenProfile.user_id == target_user_id))

        # 2. Revoke all active consents
        rev_stmt = (
            update(ConsentRecord)
            .where(ConsentRecord.user_id == target_user_id, ConsentRecord.is_granted.is_(True))
            .values(is_granted=False, revoked_at=now_utc)
        )
        await db.execute(rev_stmt)

        # 3. Revoke all active device sessions
        sess_stmt = (
            update(DeviceSession)
            .where(DeviceSession.user_id == target_user_id, DeviceSession.is_revoked.is_(False))
            .values(is_revoked=True)
        )
        await db.execute(sess_stmt)

        # 4. Record fulfilled erasure request
        priv_req = PrivacyRequest(
            user_id=target_user_id,
            request_type="RIGHT_TO_ERASURE",
            status="FULFILLED",
            requested_at=now_utc,
            completed_at=now_utc,
            fulfillment_notes="Non-urgent profile and device sessions successfully erased. Consents revoked.",
        )
        db.add(priv_req)

        # 5. Audit log
        audit = AuditLog(
            actor_user_id=caller.user_id,
            actor_role=caller.roles[0] if caller.roles else "citizen",
            action="privacy:right_to_erasure",
            resource_type="user",
            resource_id=str(target_user_id),
            correlation_id=f"erase-{uuid.uuid4().hex[:8]}",
            ip_address_hash=hash_token(client_ip),
            timestamp=now_utc,
        )
        db.add(audit)

        await db.commit()
        await db.refresh(priv_req)
        return PrivacyRequestResponse.model_validate(priv_req)

    @classmethod
    async def terminate_all_sessions(
        cls,
        caller: AuthenticatedUser,
        target_user_id: uuid.UUID,
        client_ip: str,
        db: AsyncSession,
    ) -> int:
        """Revokes all active device sessions for a user, invalidating tokens and sockets."""
        if caller.user_id != target_user_id and not caller.is_system_admin:
            raise ForbiddenException(
                "IDOR Access Denied: You cannot terminate sessions for other users.",
                code=AppErrorCode.IDOR_ACCESS_DENIED,
            )

        now_utc = datetime.now(UTC)
        stmt = (
            update(DeviceSession)
            .where(DeviceSession.user_id == target_user_id, DeviceSession.is_revoked.is_(False))
            .values(is_revoked=True)
        )
        result = await db.execute(stmt)
        count = result.rowcount if hasattr(result, "rowcount") else 1

        audit = AuditLog(
            actor_user_id=caller.user_id,
            actor_role=caller.roles[0] if caller.roles else "citizen",
            action="auth:terminate_all_sessions",
            resource_type="user",
            resource_id=str(target_user_id),
            correlation_id=f"term-sess-{uuid.uuid4().hex[:8]}",
            ip_address_hash=hash_token(client_ip),
            timestamp=now_utc,
        )
        db.add(audit)
        await db.commit()
        return count

    @classmethod
    async def execute_retention_purge(
        cls,
        table_name: str,
        retention_days: int,
        actor: AuthenticatedUser,
        client_ip: str,
        db: AsyncSession,
    ) -> RetentionPurgeResponse:
        """Executes statutory data retention purge under Jordan PDPL Article 8."""
        if not actor.is_system_admin:
            raise ForbiddenException(
                "Only System Administrators are authorized to execute statutory data retention purges.",
                code=AppErrorCode.FORBIDDEN,
            )

        now_utc = datetime.now(UTC)
        purged_count = 0

        # Enforce statutory purge on telemetry
        if table_name == "responder_locations":
            from app.models.emergency import ResponderLocation

            cutoff = now_utc - timedelta(days=retention_days)
            del_stmt = delete(ResponderLocation).where(ResponderLocation.recorded_at < cutoff)
            res = await db.execute(del_stmt)
            purged_count = res.rowcount if hasattr(res, "rowcount") else 0

        # Update or create DataRetentionRecord
        rec_stmt = select(DataRetentionRecord).where(DataRetentionRecord.table_name == table_name)
        rec = (await db.execute(rec_stmt)).scalar_one_or_none()
        if not rec:
            rec = DataRetentionRecord(
                table_name=table_name,
                retention_period_days=retention_days,
                last_purged_at=now_utc,
                records_purged_count=purged_count,
                purge_status="ACTIVE",
            )
            db.add(rec)
        else:
            rec.last_purged_at = now_utc
            rec.records_purged_count += purged_count
            rec.retention_period_days = retention_days

        # Audit log of statutory retention purge
        audit = AuditLog(
            actor_user_id=actor.user_id,
            actor_role=SystemRole.SYSTEM_ADMIN.value,
            action="privacy:retention_purge",
            resource_type="data_retention_records",
            resource_id=table_name,
            new_state={"retention_days": retention_days, "purged_records": purged_count},
            correlation_id=f"retention-{uuid.uuid4().hex[:8]}",
            ip_address_hash=hash_token(client_ip),
            timestamp=now_utc,
        )
        db.add(audit)
        await db.commit()

        return RetentionPurgeResponse(
            table_name=table_name,
            retention_days=retention_days,
            records_purged_count=purged_count,
            purged_at=now_utc,
            status="PURGED_SUCCESSFULLY",
        )
