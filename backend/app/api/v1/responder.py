"""Responder Operations & Secure Location Management API Endpoints for MED-RESCUE Jordan.

Endpoints:
- POST /api/v1/responder/duty/start: Begin authorized duty session with explicit consent.
- POST /api/v1/responder/duty/end: Conclude duty shift and immediately terminate location tracking.
- POST /api/v1/responder/location: Submit location update during active duty (accuracy & bounds checked).
- GET  /api/v1/responder/{responder_id}/location: View latest location (multi-tenant guard + audit log).
- POST /api/v1/responder/location/retention/purge: Statutory 24-hour location purge under Jordan PDPL.
- GET  /api/v1/responder/dashboard: Clinical dispatch board access.
"""

import uuid
from datetime import UTC, datetime
from typing import Any

from fastapi import APIRouter, Depends, Query, Request, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db_session
from app.permissions.rbac import (
    AuthenticatedUser,
    SystemRole,
    get_current_user_claims,
    require_role,
)
from app.schemas.common import ApiResponseEnvelope
from app.schemas.responder_location import (
    DutySessionResponse,
    DutySessionStatus,
    EndDutySessionRequest,
    PurgeTelemetryResponse,
    ResponderLocationResponse,
    StartDutySessionRequest,
    SubmitLocationRequest,
)
from app.services.location_realtime import realtime_location_hub
from app.services.responder_location_service import ResponderLocationService

router = APIRouter(prefix="/responder", tags=["Responder Operations & Location Telemetry"])


@router.get(
    "/dashboard",
    response_model=ApiResponseEnvelope[dict[str, Any]],
    summary="Access responder clinical dispatch board",
    status_code=status.HTTP_200_OK,
)
async def get_responder_dashboard(
    request: Request,
    current_user: AuthenticatedUser = Depends(require_role(SystemRole.VERIFIED_RESPONDER)),
) -> ApiResponseEnvelope[dict[str, Any]]:
    """Protected endpoint: Only verified responders may access dispatch board."""
    correlation_id = getattr(request.state, "correlation_id", "resp-dash")
    return ApiResponseEnvelope(
        success=True,
        data={
            "status": "READY",
            "responder_id": str(current_user.user_id),
            "assigned_active_incidents": 0,
        },
        correlationId=correlation_id,
    )


@router.post(
    "/duty/start",
    response_model=ApiResponseEnvelope[DutySessionResponse],
    summary="Authorize and start a field response duty shift with explicit tracking consent",
    status_code=status.HTTP_201_CREATED,
)
async def start_duty_session(
    payload: StartDutySessionRequest,
    request: Request,
    current_user: AuthenticatedUser = Depends(require_role(SystemRole.VERIFIED_RESPONDER)),
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[DutySessionResponse]:
    """Starts an authorized duty shift. Location tracking is only permitted during active sessions."""
    correlation_id = getattr(request.state, "correlation_id", "duty-start")
    client_ip = request.client.host if request.client else "127.0.0.1"

    session = await ResponderLocationService.start_duty_session(
        caller=current_user,
        payload=payload,
        db=db,
        ip_address=client_ip,
    )

    data = DutySessionResponse(
        id=session.id,
        responder_profile_id=session.responder_profile_id,
        organization_id=session.organization_id,
        started_at=session.started_at,
        scheduled_end_at=session.scheduled_end_at,
        ended_at=session.ended_at,
        status=DutySessionStatus(session.status),
        consent_granted=session.consent_granted,
        operating_radius_meters=session.operating_radius_meters,
        last_location_at=session.last_location_at,
        is_active=session.status == DutySessionStatus.ACTIVE.value,
    )

    return ApiResponseEnvelope(
        success=True,
        data=data,
        correlationId=correlation_id,
    )


@router.post(
    "/duty/end",
    response_model=ApiResponseEnvelope[DutySessionResponse],
    summary="Conclude duty shift and immediately terminate location telemetry tracking",
    status_code=status.HTTP_200_OK,
)
async def end_duty_session(
    payload: EndDutySessionRequest,
    request: Request,
    current_user: AuthenticatedUser = Depends(require_role(SystemRole.VERIFIED_RESPONDER)),
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[DutySessionResponse]:
    """Concludes duty shift. Location tracking terminates immediately pursuant to privacy rules."""
    correlation_id = getattr(request.state, "correlation_id", "duty-end")
    client_ip = request.client.host if request.client else "127.0.0.1"

    session = await ResponderLocationService.end_duty_session(
        caller=current_user,
        payload=payload,
        db=db,
        ip_address=client_ip,
    )

    # Broadcast to dashboard subscribers that unit went off duty
    await realtime_location_hub.broadcast_duty_terminated(
        organization_id=session.organization_id,
        responder_profile_id=session.responder_profile_id,
        reason=payload.termination_reason,
    )

    data = DutySessionResponse(
        id=session.id,
        responder_profile_id=session.responder_profile_id,
        organization_id=session.organization_id,
        started_at=session.started_at,
        scheduled_end_at=session.scheduled_end_at,
        ended_at=session.ended_at,
        status=DutySessionStatus(session.status),
        consent_granted=session.consent_granted,
        operating_radius_meters=session.operating_radius_meters,
        last_location_at=session.last_location_at,
        is_active=False,
    )

    return ApiResponseEnvelope(
        success=True,
        data=data,
        correlationId=correlation_id,
    )


@router.post(
    "/location",
    response_model=ApiResponseEnvelope[dict[str, Any]],
    summary="Submit location telemetry update during active, authorized duty",
    status_code=status.HTTP_201_CREATED,
)
async def submit_location(
    payload: SubmitLocationRequest,
    request: Request,
    current_user: AuthenticatedUser = Depends(require_role(SystemRole.VERIFIED_RESPONDER)),
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[dict[str, Any]]:
    """Submits location telemetry. Rejects submissions if responder is off duty or consent is missing."""
    correlation_id = getattr(request.state, "correlation_id", "loc-submit")

    loc = await ResponderLocationService.record_location(
        caller=current_user,
        payload=payload,
        db=db,
    )

    # Broadcast to active dashboard subscribers
    org_id = getattr(loc, "organization_id", None)
    if org_id:
        await realtime_location_hub.broadcast_location_update(
            organization_id=org_id,
            responder_profile_id=loc.responder_profile_id,
            location_data={
                "latitude": float(loc.latitude),
                "longitude": float(loc.longitude),
                "accuracy_meters": float(loc.accuracy_meters) if loc.accuracy_meters else None,
                "recorded_at": loc.recorded_at,
            },
        )

    return ApiResponseEnvelope(
        success=True,
        data={
            "id": str(loc.id),
            "recorded_at": loc.recorded_at.isoformat(),
            "status": "RECORDED",
        },
        correlationId=correlation_id,
    )


@router.get(
    "/{responder_id}/location",
    response_model=ApiResponseEnvelope[ResponderLocationResponse],
    summary="Retrieve latest location of a responder with multi-tenant check and access auditing",
    status_code=status.HTTP_200_OK,
)
async def get_responder_location(
    responder_id: uuid.UUID,
    request: Request,
    current_user: AuthenticatedUser = Depends(get_current_user_claims),
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[ResponderLocationResponse]:
    """Retrieves verified location. Enforces cross-organization access controls and records access audit."""
    correlation_id = getattr(request.state, "correlation_id", "loc-get")
    client_ip = request.client.host if request.client else "127.0.0.1"

    loc_response = await ResponderLocationService.get_responder_location(
        responder_profile_id=responder_id,
        caller=current_user,
        db=db,
        ip_address=client_ip,
    )

    return ApiResponseEnvelope(
        success=True,
        data=loc_response,
        correlationId=correlation_id,
    )


@router.get(
    "/{responder_id}/location/history",
    response_model=ApiResponseEnvelope[list[ResponderLocationResponse]],
    summary="Retrieve location history of a responder with strict multi-tenant authorization",
    status_code=status.HTTP_200_OK,
)
async def get_responder_location_history(
    responder_id: uuid.UUID,
    request: Request,
    limit: int = Query(default=50, ge=1, le=100),
    current_user: AuthenticatedUser = Depends(get_current_user_claims),
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[list[ResponderLocationResponse]]:
    """Retrieves responder location history. Citizens and cross-organization actors receive 403 Forbidden."""
    correlation_id = getattr(request.state, "correlation_id", "loc-hist")
    client_ip = request.client.host if request.client else "127.0.0.1"

    history = await ResponderLocationService.get_location_history(
        responder_profile_id=responder_id,
        caller=current_user,
        db=db,
        ip_address=client_ip,
        limit=limit,
    )

    return ApiResponseEnvelope(
        success=True,
        data=history,
        correlationId=correlation_id,
    )


@router.post(
    "/location/retention/purge",
    response_model=ApiResponseEnvelope[PurgeTelemetryResponse],
    summary="Purge ephemeral location telemetry older than statutory 24 hours under Jordan PDPL",
    status_code=status.HTTP_200_OK,
)
async def purge_retention_telemetry(
    request: Request,
    retention_hours: int = Query(default=24, ge=1, le=168, description="Retention window in hours"),
    current_user: AuthenticatedUser = Depends(
        require_role(SystemRole.SYSTEM_ADMIN, SystemRole.MEDICAL_SUPERVISOR)
    ),
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[PurgeTelemetryResponse]:
    """Purges expired location records to comply with statutory privacy data minimization."""
    correlation_id = getattr(request.state, "correlation_id", "loc-purge")

    count = await ResponderLocationService.purge_expired_telemetry(
        db=db,
        retention_hours=retention_hours,
    )

    data = PurgeTelemetryResponse(
        purged_records_count=count,
        retention_hours=retention_hours,
        timestamp=datetime.now(UTC),
    )

    return ApiResponseEnvelope(
        success=True,
        data=data,
        correlationId=correlation_id,
    )
