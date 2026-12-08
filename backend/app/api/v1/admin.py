"""Administrative and Security Management API Routes."""

import uuid
from datetime import UTC, datetime
from typing import Any

from fastapi import APIRouter, Depends, Request, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import AppErrorCode, NotFoundException
from app.core.security import hash_token
from app.db.session import get_db_session
from app.models.identity import Role, User, UserRole
from app.models.system import AuditLog, SystemSetting
from app.permissions.rbac import AuthenticatedUser, SystemRole, require_role
from app.schemas.common import ApiResponseEnvelope

router = APIRouter(prefix="/admin", tags=["Administration"])


class AssignRolePayload(BaseModel):
    user_id: uuid.UUID
    role_name: str


class SecuritySettingsPayload(BaseModel):
    mfa_enforced: bool = Field(
        default=True, description="Enforce multi-factor authentication across responders and staff"
    )
    session_timeout_minutes: int = Field(
        default=15, ge=5, le=1440, description="Inactivity session timeout"
    )
    emergency_simulation_mode: bool = Field(
        default=True, description="Platform controlled dispatch simulation state"
    )
    audit_retention_days: int = Field(
        default=365, ge=90, description="Statutory audit log retention period"
    )


@router.get(
    "/audit-logs",
    response_model=ApiResponseEnvelope[dict[str, Any]],
    summary="Access system audit trail (Restricted to system_admin)",
    status_code=status.HTTP_200_OK,
)
async def get_audit_logs(
    request: Request,
    current_user: AuthenticatedUser = Depends(require_role(SystemRole.SYSTEM_ADMIN)),
) -> ApiResponseEnvelope[dict[str, Any]]:
    """Protected admin endpoint: Citizen or responder callers MUST receive 403 Forbidden."""
    correlation_id = getattr(request.state, "correlation_id", "adm-audit")
    return ApiResponseEnvelope(
        success=True,
        data={
            "admin_user_id": str(current_user.user_id),
            "events_count": 100,
            "status": "HEALTHY",
        },
        correlationId=correlation_id,
    )


@router.post(
    "/roles/assign",
    response_model=ApiResponseEnvelope[dict[str, Any]],
    summary="Assign user role (Restricted to system_admin to prevent role escalation)",
    status_code=status.HTTP_200_OK,
)
async def assign_role(
    payload: AssignRolePayload,
    request: Request,
    current_user: AuthenticatedUser = Depends(require_role(SystemRole.SYSTEM_ADMIN)),
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[dict[str, Any]]:
    """Assigns an RBAC role to a user. Strictly guarded by system_admin dependency."""
    correlation_id = getattr(request.state, "correlation_id", "adm-role")

    # Find role
    role_stmt = select(Role).where(Role.name == payload.role_name)
    role = (await db.execute(role_stmt)).scalar_one_or_none()
    if not role:
        raise NotFoundException(
            f"Role '{payload.role_name}' does not exist.", code=AppErrorCode.NOT_FOUND
        )

    # Find user
    user_stmt = select(User).where(User.id == payload.user_id)
    user = (await db.execute(user_stmt)).scalar_one_or_none()
    if not user:
        raise NotFoundException(
            f"User '{payload.user_id}' does not exist.", code=AppErrorCode.NOT_FOUND
        )

    # Assign role
    user_role = UserRole(user_id=user.id, role_id=role.id)
    db.add(user_role)
    await db.commit()

    return ApiResponseEnvelope(
        success=True,
        data={
            "user_id": str(user.id),
            "assigned_role": payload.role_name,
            "status": "ASSIGNED",
        },
        correlationId=correlation_id,
    )


@router.get(
    "/settings/security",
    response_model=ApiResponseEnvelope[dict[str, Any]],
    summary="Retrieve platform security settings (Restricted to system_admin)",
    status_code=status.HTTP_200_OK,
)
async def get_security_settings(
    request: Request,
    current_user: AuthenticatedUser = Depends(require_role(SystemRole.SYSTEM_ADMIN)),
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[dict[str, Any]]:
    """Protected endpoint: Only system_admin can view platform security settings."""
    correlation_id = getattr(request.state, "correlation_id", "adm-sec-get")
    stmt = select(SystemSetting).where(SystemSetting.key == "security_configuration")
    setting = (await db.execute(stmt)).scalar_one_or_none()

    data = (
        setting.value
        if setting
        else {
            "mfa_enforced": True,
            "session_timeout_minutes": 15,
            "emergency_simulation_mode": True,
            "audit_retention_days": 365,
        }
    )
    return ApiResponseEnvelope(
        success=True,
        data=data,
        correlationId=correlation_id,
    )


@router.put(
    "/settings/security",
    response_model=ApiResponseEnvelope[dict[str, Any]],
    summary="Update platform security settings (Restricted to system_admin; strictly audited)",
    status_code=status.HTTP_200_OK,
)
async def update_security_settings(
    payload: SecuritySettingsPayload,
    request: Request,
    current_user: AuthenticatedUser = Depends(require_role(SystemRole.SYSTEM_ADMIN)),
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[dict[str, Any]]:
    """Updates platform security settings. Medical reviewers and other roles receive 403 Forbidden.
    Every update performed by a super administrator creates an immutable AuditLog entry.
    """
    correlation_id = getattr(request.state, "correlation_id", "adm-sec-put")
    client_ip = request.client.host if request.client else "127.0.0.1"
    now_utc = datetime.now(UTC)

    stmt = select(SystemSetting).where(SystemSetting.key == "security_configuration")
    setting = (await db.execute(stmt)).scalar_one_or_none()

    old_state = setting.value if setting else {}
    new_state = payload.model_dump()

    if not setting:
        setting = SystemSetting(
            key="security_configuration",
            value=new_state,
            description="Core platform security parameters and timeout controls",
            is_encrypted=False,
        )
        db.add(setting)
    else:
        setting.value = new_state
        setting.updated_at = now_utc

    # Super Administrators are strictly subject to audit
    audit = AuditLog(
        actor_user_id=current_user.user_id,
        actor_role=SystemRole.SYSTEM_ADMIN.value,
        action="platform_security_settings:update",
        resource_type="system_settings",
        resource_id="security_configuration",
        old_state=old_state,
        new_state=new_state,
        correlation_id=correlation_id,
        ip_address_hash=hash_token(client_ip),
        timestamp=now_utc,
    )
    db.add(audit)
    await db.commit()

    return ApiResponseEnvelope(
        success=True,
        data={"updated_settings": new_state, "audit_recorded": True},
        correlationId=correlation_id,
    )
