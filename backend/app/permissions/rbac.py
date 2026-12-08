"""Role-Based Access Control (RBAC), Multi-Tenant Isolation, and IDOR Guards."""

import uuid
from collections.abc import Awaitable, Callable
from enum import Enum

from fastapi import Depends, Header
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import (
    AppErrorCode,
    ForbiddenException,
    UnauthorizedException,
)
from app.core.security import decode_token
from app.db.session import db_execute
from app.models.identity import OrganizationMember


class SystemRole(str, Enum):
    """Platform system roles."""

    CITIZEN = "citizen"
    VERIFIED_RESPONDER = "verified_responder"
    DISPATCHER = "dispatcher"
    FACILITY_ADMIN = "facility_admin"
    ORG_ADMIN = "org_admin"
    MEDICAL_SUPERVISOR = "medical_supervisor"
    SYSTEM_ADMIN = "system_admin"


class AuthenticatedUser:
    """Authenticated caller principal context extracted from validated JWT token."""

    def __init__(
        self,
        user_id: uuid.UUID,
        roles: list[str],
        permissions: list[str],
        session_id: uuid.UUID,
    ) -> None:
        self.user_id = user_id
        self.roles = roles
        self.permissions = permissions
        self.session_id = session_id

    @property
    def is_system_admin(self) -> bool:
        return SystemRole.SYSTEM_ADMIN.value in self.roles

    @property
    def is_responder(self) -> bool:
        return SystemRole.VERIFIED_RESPONDER.value in self.roles

    @property
    def is_citizen(self) -> bool:
        return SystemRole.CITIZEN.value in self.roles

    @property
    def is_org_admin(self) -> bool:
        return SystemRole.ORG_ADMIN.value in self.roles

    def has_role(self, role: str | SystemRole) -> bool:
        role_val = role.value if isinstance(role, SystemRole) else role
        return role_val in self.roles or self.is_system_admin

    def has_any_role(self, *roles: str | SystemRole) -> bool:
        return any(self.has_role(r) for r in roles)


async def get_current_user_claims(
    authorization: str | None = Header(None, alias="Authorization"),
) -> AuthenticatedUser:
    """Extracts, verifies, and parses JWT Bearer token claims."""
    if not authorization:
        raise UnauthorizedException(
            "Missing Authorization header",
            code=AppErrorCode.UNAUTHORIZED,
        )

    parts = authorization.split()
    if len(parts) != 2 or parts[0].lower() != "bearer":
        raise UnauthorizedException(
            "Invalid authorization header format. Expected 'Bearer <token>'.",
            code=AppErrorCode.TOKEN_INVALID,
        )

    token = parts[1]
    claims = decode_token(token, expected_type="access")

    try:
        user_id = uuid.UUID(claims["sub"])
        session_id = uuid.UUID(claims["session_id"])
    except (ValueError, KeyError) as e:
        raise UnauthorizedException(
            "Token payload contains invalid identifiers.",
            code=AppErrorCode.TOKEN_INVALID,
        ) from e

    return AuthenticatedUser(
        user_id=user_id,
        roles=claims.get("roles", []),
        permissions=claims.get("permissions", []),
        session_id=session_id,
    )


def require_role(
    *allowed_roles: str | SystemRole,
) -> Callable[..., Awaitable[AuthenticatedUser]]:
    """FastAPI dependency factory enforcing that caller possesses at least one authorized role."""
    role_strings = [r.value if isinstance(r, SystemRole) else r for r in allowed_roles]

    async def role_checker(
        current_user: AuthenticatedUser = Depends(get_current_user_claims),
    ) -> AuthenticatedUser:
        if not current_user.has_any_role(*role_strings):
            raise ForbiddenException(
                f"Access denied. Required roles: {role_strings}. Caller roles: {current_user.roles}.",
                code=AppErrorCode.FORBIDDEN,
                details={"required_roles": role_strings, "caller_roles": current_user.roles},
            )
        return current_user

    return role_checker


async def verify_organization_access(
    organization_id: uuid.UUID,
    user: AuthenticatedUser,
    db: AsyncSession,
    required_membership_roles: list[str] | None = None,
) -> OrganizationMember:
    """Enforces multi-tenant isolation. Prevents cross-organization data leakage.

    System Admin possesses global operational override.
    Other users must have an active membership in the target organization.
    """
    if user.is_system_admin:
        # System admin passes tenant guard
        return OrganizationMember(
            organization_id=organization_id,
            user_id=user.user_id,
            membership_role="ADMIN",
            is_active=True,
        )

    stmt = select(OrganizationMember).where(
        OrganizationMember.organization_id == organization_id,
        OrganizationMember.user_id == user.user_id,
        OrganizationMember.is_active.is_(True),
    )
    result = await db_execute(db, stmt)
    membership: OrganizationMember | None = result.scalar_one_or_none()

    if not membership:
        raise ForbiddenException(
            f"Cross-organization access denied. You are not an active member of organization '{organization_id}'.",
            code=AppErrorCode.CROSS_TENANT_ACCESS_DENIED,
            details={"requested_org_id": str(organization_id)},
        )

    if required_membership_roles and membership.membership_role not in required_membership_roles:
        raise ForbiddenException(
            f"Insufficient organization privileges. Required: {required_membership_roles}, found: {membership.membership_role}.",
            code=AppErrorCode.FORBIDDEN,
        )

    return membership


def verify_incident_access(
    incident_citizen_id: uuid.UUID | None,
    incident_responder_profile_id: uuid.UUID | None,
    caller: AuthenticatedUser,
    caller_responder_profile_id: uuid.UUID | None = None,
) -> None:
    """Enforces object-level access control (IDOR protection) on emergency incidents.

    Rules:
    - System Admin and Dispatcher have operational oversight.
    - Citizen can ONLY access incidents they submitted (`citizen_user_id == caller.user_id`).
    - Responder can ONLY access incidents assigned to their responder profile.
    - Any attempt to access another entity's incident is blocked with 403 IDOR_ACCESS_DENIED.
    """
    if caller.has_any_role(SystemRole.SYSTEM_ADMIN, SystemRole.DISPATCHER):
        return

    # Citizen access check
    if caller.is_citizen and incident_citizen_id == caller.user_id:
        return

    # Responder access check
    if caller.is_responder:
        if (
            caller_responder_profile_id
            and incident_responder_profile_id == caller_responder_profile_id
        ):
            return

    raise ForbiddenException(
        "Insecure Direct Object Reference (IDOR) blocked: You are not authorized to view or modify this incident.",
        code=AppErrorCode.IDOR_ACCESS_DENIED,
    )
