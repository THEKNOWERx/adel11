"""Privacy Governance and Jordan PDPL Compliance API Routes."""

import uuid
from typing import Any

from fastapi import APIRouter, Depends, Request, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db_session
from app.permissions.rbac import (
    AuthenticatedUser,
    SystemRole,
    get_current_user_claims,
    require_role,
)
from app.schemas.common import ApiResponseEnvelope
from app.schemas.privacy import (
    ConsentGrantRequest,
    ConsentRecordResponse,
    ConsentWithdrawRequest,
    DataExportResponse,
    MedicalProfileResponse,
    MedicalProfileUpdateRequest,
    PrivacyRequestResponse,
    RetentionPurgeRequest,
    RetentionPurgeResponse,
)
from app.services.privacy_service import PrivacyService

router = APIRouter(prefix="/privacy", tags=["Privacy Governance & Jordan PDPL"])


@router.post(
    "/consent/grant",
    response_model=ApiResponseEnvelope[ConsentRecordResponse],
    summary="Record explicit opt-in consent (Jordan PDPL Article 5)",
    status_code=status.HTTP_201_CREATED,
)
async def grant_consent(
    payload: ConsentGrantRequest,
    request: Request,
    current_user: AuthenticatedUser = Depends(get_current_user_claims),
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[ConsentRecordResponse]:
    correlation_id = getattr(request.state, "correlation_id", "priv-grant")
    client_ip = request.client.host if request.client else "127.0.0.1"

    consent = await PrivacyService.grant_consent(
        user_id=current_user.user_id,
        payload=payload,
        client_ip=client_ip,
        db=db,
    )
    return ApiResponseEnvelope(
        success=True,
        data=ConsentRecordResponse.model_validate(consent),
        correlationId=correlation_id,
    )


@router.post(
    "/consent/withdraw",
    response_model=ApiResponseEnvelope[PrivacyRequestResponse],
    summary="Withdraw consent (Jordan PDPL Article 5 & 8)",
    status_code=status.HTTP_200_OK,
)
async def withdraw_consent(
    payload: ConsentWithdrawRequest,
    request: Request,
    current_user: AuthenticatedUser = Depends(get_current_user_claims),
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[PrivacyRequestResponse]:
    correlation_id = getattr(request.state, "correlation_id", "priv-withdraw")
    client_ip = request.client.host if request.client else "127.0.0.1"

    req_record = await PrivacyService.withdraw_consent(
        user_id=current_user.user_id,
        payload=payload,
        client_ip=client_ip,
        db=db,
    )
    return ApiResponseEnvelope(
        success=True,
        data=PrivacyRequestResponse.model_validate(req_record),
        correlationId=correlation_id,
    )


@router.get(
    "/export/{user_id}",
    response_model=ApiResponseEnvelope[DataExportResponse],
    summary="Subject Access Request (SAR) data export (Jordan PDPL Article 7)",
    status_code=status.HTTP_200_OK,
)
async def export_data(
    user_id: uuid.UUID,
    request: Request,
    current_user: AuthenticatedUser = Depends(get_current_user_claims),
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[DataExportResponse]:
    correlation_id = getattr(request.state, "correlation_id", "priv-export")
    client_ip = request.client.host if request.client else "127.0.0.1"

    export_pkg = await PrivacyService.export_user_data(
        caller=current_user,
        target_user_id=user_id,
        client_ip=client_ip,
        db=db,
    )
    return ApiResponseEnvelope(
        success=True,
        data=export_pkg,
        correlationId=correlation_id,
    )


@router.get(
    "/medical-profile/{user_id}",
    response_model=ApiResponseEnvelope[MedicalProfileResponse],
    summary="Retrieve citizen non-urgent medical profile with strict IDOR protection",
    status_code=status.HTTP_200_OK,
)
async def get_medical_profile(
    user_id: uuid.UUID,
    request: Request,
    current_user: AuthenticatedUser = Depends(get_current_user_claims),
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[MedicalProfileResponse]:
    correlation_id = getattr(request.state, "correlation_id", "priv-med-get")
    profile = await PrivacyService.get_medical_profile(
        caller=current_user,
        target_user_id=user_id,
        db=db,
    )
    return ApiResponseEnvelope(
        success=True,
        data=profile,
        correlationId=correlation_id,
    )


@router.put(
    "/medical-profile/{user_id}",
    response_model=ApiResponseEnvelope[MedicalProfileResponse],
    summary="Right to Rectification (Data Correction) under Jordan PDPL Article 7",
    status_code=status.HTTP_200_OK,
)
async def update_medical_profile(
    user_id: uuid.UUID,
    payload: MedicalProfileUpdateRequest,
    request: Request,
    current_user: AuthenticatedUser = Depends(get_current_user_claims),
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[MedicalProfileResponse]:
    correlation_id = getattr(request.state, "correlation_id", "priv-med-put")
    client_ip = request.client.host if request.client else "127.0.0.1"

    profile = await PrivacyService.update_medical_profile(
        caller=current_user,
        target_user_id=user_id,
        payload=payload,
        client_ip=client_ip,
        db=db,
    )
    return ApiResponseEnvelope(
        success=True,
        data=profile,
        correlationId=correlation_id,
    )


@router.post(
    "/erasure/{user_id}",
    response_model=ApiResponseEnvelope[PrivacyRequestResponse],
    summary="Right to Erasure (Deletion request) under Jordan PDPL Article 8",
    status_code=status.HTTP_200_OK,
)
async def request_erasure(
    user_id: uuid.UUID,
    request: Request,
    current_user: AuthenticatedUser = Depends(get_current_user_claims),
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[PrivacyRequestResponse]:
    correlation_id = getattr(request.state, "correlation_id", "priv-erase")
    client_ip = request.client.host if request.client else "127.0.0.1"

    result = await PrivacyService.request_erasure(
        caller=current_user,
        target_user_id=user_id,
        client_ip=client_ip,
        db=db,
    )
    return ApiResponseEnvelope(
        success=True,
        data=result,
        correlationId=correlation_id,
    )


@router.post(
    "/sessions/terminate-all/{user_id}",
    response_model=ApiResponseEnvelope[dict[str, Any]],
    summary="Terminate and revoke all active device sessions for a user",
    status_code=status.HTTP_200_OK,
)
async def terminate_all_sessions(
    user_id: uuid.UUID,
    request: Request,
    current_user: AuthenticatedUser = Depends(get_current_user_claims),
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[dict[str, Any]]:
    correlation_id = getattr(request.state, "correlation_id", "priv-sess-term")
    client_ip = request.client.host if request.client else "127.0.0.1"

    count = await PrivacyService.terminate_all_sessions(
        caller=current_user,
        target_user_id=user_id,
        client_ip=client_ip,
        db=db,
    )
    return ApiResponseEnvelope(
        success=True,
        data={"user_id": str(user_id), "revoked_sessions_count": count, "status": "TERMINATED"},
        correlationId=correlation_id,
    )


@router.post(
    "/retention/purge",
    response_model=ApiResponseEnvelope[RetentionPurgeResponse],
    summary="Execute statutory data retention purge (Restricted to system_admin)",
    status_code=status.HTTP_200_OK,
)
async def execute_retention_purge(
    payload: RetentionPurgeRequest,
    request: Request,
    current_user: AuthenticatedUser = Depends(require_role(SystemRole.SYSTEM_ADMIN)),
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[RetentionPurgeResponse]:
    correlation_id = getattr(request.state, "correlation_id", "priv-purge")
    client_ip = request.client.host if request.client else "127.0.0.1"

    purge_result = await PrivacyService.execute_retention_purge(
        table_name=payload.table_name,
        retention_days=payload.retention_days,
        actor=current_user,
        client_ip=client_ip,
        db=db,
    )
    return ApiResponseEnvelope(
        success=True,
        data=purge_result,
        correlationId=correlation_id,
    )
