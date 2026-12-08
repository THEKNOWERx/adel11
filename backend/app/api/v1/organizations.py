"""Multi-tenant Organization API Routes (Restricted by tenant isolation)."""

import uuid
from typing import Any

from fastapi import APIRouter, Depends, Request, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db_session
from app.permissions.rbac import (
    AuthenticatedUser,
    get_current_user_claims,
    verify_organization_access,
)
from app.schemas.common import ApiResponseEnvelope

router = APIRouter(prefix="/organizations", tags=["Organizations"])


@router.get(
    "/{organization_id}/private-data",
    response_model=ApiResponseEnvelope[dict[str, Any]],
    summary="Access confidential organization tenant data",
    status_code=status.HTTP_200_OK,
)
async def get_organization_private_data(
    organization_id: uuid.UUID,
    request: Request,
    current_user: AuthenticatedUser = Depends(get_current_user_claims),
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[dict[str, Any]]:
    """Guards against Cross-Organization Data Leakage.

    Admins of Org A attempting to access Org B MUST receive 403 CROSS_TENANT_ACCESS_DENIED.
    """
    correlation_id = getattr(request.state, "correlation_id", "org-sec")
    membership = await verify_organization_access(organization_id, current_user, db)

    return ApiResponseEnvelope(
        success=True,
        data={
            "organization_id": str(organization_id),
            "tenant_name": "Confidential Tenant Partition",
            "caller_role": membership.membership_role,
            "private_records_count": 42,
        },
        correlationId=correlation_id,
    )
