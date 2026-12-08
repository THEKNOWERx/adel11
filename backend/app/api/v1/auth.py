"""Authentication and Session Management API Routes."""

from typing import Any

from fastapi import APIRouter, Depends, Request, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db_session
from app.permissions.rbac import AuthenticatedUser, get_current_user_claims
from app.schemas.auth import (
    AuthTokensResponse,
    LogoutPayload,
    OtpRequestPayload,
    OtpVerifyPayload,
    RefreshTokenPayload,
    UserProfileSummary,
)
from app.schemas.common import ApiResponseEnvelope
from app.services.auth_service import AuthService

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post(
    "/otp/request",
    response_model=ApiResponseEnvelope[dict[str, Any]],
    summary="Request a secure SMS OTP verification code",
    status_code=status.HTTP_200_OK,
)
async def request_otp(
    payload: OtpRequestPayload,
    request: Request,
) -> ApiResponseEnvelope[dict[str, Any]]:
    client_ip = request.client.host if request.client else "127.0.0.1"
    correlation_id = getattr(request.state, "correlation_id", "auth-req")

    result = await AuthService.request_otp(payload, client_ip)
    return ApiResponseEnvelope(
        success=True,
        data=result,
        correlationId=correlation_id,
    )


@router.post(
    "/otp/verify",
    response_model=ApiResponseEnvelope[AuthTokensResponse],
    summary="Verify OTP and issue session tokens",
    status_code=status.HTTP_200_OK,
)
async def verify_otp(
    payload: OtpVerifyPayload,
    request: Request,
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[AuthTokensResponse]:
    correlation_id = getattr(request.state, "correlation_id", "auth-ver")
    tokens = await AuthService.verify_otp(payload, db)

    return ApiResponseEnvelope(
        success=True,
        data=tokens,
        correlationId=correlation_id,
    )


@router.post(
    "/refresh",
    response_model=ApiResponseEnvelope[AuthTokensResponse],
    summary="Rotate refresh token and issue fresh access token",
    status_code=status.HTTP_200_OK,
)
async def refresh_tokens(
    payload: RefreshTokenPayload,
    request: Request,
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[AuthTokensResponse]:
    correlation_id = getattr(request.state, "correlation_id", "auth-ref")
    tokens = await AuthService.refresh_tokens(payload, db)

    return ApiResponseEnvelope(
        success=True,
        data=tokens,
        correlationId=correlation_id,
    )


@router.post(
    "/logout",
    response_model=ApiResponseEnvelope[dict[str, Any]],
    summary="Revoke active device session",
    status_code=status.HTTP_200_OK,
)
async def logout(
    request: Request,
    payload: LogoutPayload | None = None,
    current_user: AuthenticatedUser = Depends(get_current_user_claims),
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[dict[str, Any]]:
    correlation_id = getattr(request.state, "correlation_id", "auth-out")
    await AuthService.logout(current_user.session_id, db)

    return ApiResponseEnvelope(
        success=True,
        data={"message": "Session revoked successfully."},
        correlationId=correlation_id,
    )


@router.get(
    "/me",
    response_model=ApiResponseEnvelope[UserProfileSummary],
    summary="Get authenticated user profile",
    status_code=status.HTTP_200_OK,
)
async def get_my_profile(
    request: Request,
    current_user: AuthenticatedUser = Depends(get_current_user_claims),
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[UserProfileSummary]:
    correlation_id = getattr(request.state, "correlation_id", "auth-me")
    profile = await AuthService.get_user_profile(current_user.user_id, db)

    return ApiResponseEnvelope(
        success=True,
        data=profile,
        correlationId=correlation_id,
    )
