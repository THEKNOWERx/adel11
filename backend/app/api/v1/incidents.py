"""Emergency Incident Management API Endpoints for MED-RESCUE Jordan.

Endpoints:
- POST /api/v1/incidents: Submit a new incident (Idempotency & Proximity Duplicate Detection).
- GET  /api/v1/incidents/{incident_id}: Get incident detail (Strict IDOR Validation).
- GET  /api/v1/incidents: List incidents scoped to caller's role.
- POST /api/v1/incidents/{incident_id}/review: Dispatcher intake review (START_REVIEW, APPROVE, REJECT).
- POST /api/v1/incidents/{incident_id}/assign: Dispatcher assignment with optimistic concurrency control.
- POST /api/v1/incidents/{incident_id}/status: Operational lifecycle transitions.
- POST /api/v1/incidents/{incident_id}/cancel: Incident cancellation with audit justification.

Critical Safety:
All incidents operate under controlled simulation mode to prevent real ambulance dispatch.
"""

import uuid

from fastapi import APIRouter, Depends, Header, Query, Request, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db_session
from app.permissions.rbac import (
    AuthenticatedUser,
    get_current_user_claims,
)
from app.schemas.common import ApiResponseEnvelope
from app.schemas.incidents import (
    AssignIncidentRequest,
    CancelIncidentRequest,
    CreateIncidentRequest,
    IncidentResponse,
    ReviewIncidentRequest,
    UpdateIncidentStatusRequest,
)
from app.services.incident_service import IncidentService

router = APIRouter(prefix="/incidents", tags=["Emergency Incidents & Dispatch"])


@router.post(
    "",
    response_model=ApiResponseEnvelope[IncidentResponse],
    summary="Submit an emergency incident (Controlled Simulation Mode)",
    status_code=status.HTTP_201_CREATED,
)
async def create_incident(
    payload: CreateIncidentRequest,
    request: Request,
    response: Response,
    x_idempotency_key: str | None = Header(default=None, alias="X-Idempotency-Key"),
    current_user: AuthenticatedUser = Depends(get_current_user_claims),
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[IncidentResponse]:
    """Submits an emergency incident with idempotency support and duplicate submission prevention."""
    correlation_id = getattr(request.state, "correlation_id", "inc-create")

    # Prefer header idempotency key if provided
    if x_idempotency_key:
        payload.idempotency_key = x_idempotency_key

    incident, is_replay = await IncidentService.create_incident(
        payload=payload,
        reporter_user_id=current_user.user_id,
        db=db,
    )

    if is_replay:
        response.status_code = status.HTTP_200_OK
        response.headers["X-Idempotent-Replay"] = "true"

    incident_response = IncidentService.to_incident_response(incident)
    return ApiResponseEnvelope(
        success=True,
        data=incident_response,
        correlationId=correlation_id,
    )


@router.get(
    "/{incident_id}",
    response_model=ApiResponseEnvelope[IncidentResponse],
    summary="Retrieve incident details with object-level IDOR validation",
    status_code=status.HTTP_200_OK,
)
async def get_incident(
    incident_id: uuid.UUID,
    request: Request,
    current_user: AuthenticatedUser = Depends(get_current_user_claims),
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[IncidentResponse]:
    """Retrieves full incident details with strict IDOR access control."""
    correlation_id = getattr(request.state, "correlation_id", "inc-get")
    incident = await IncidentService.get_incident(
        incident_id=incident_id,
        caller=current_user,
        db=db,
    )
    return ApiResponseEnvelope(
        success=True,
        data=IncidentService.to_incident_response(incident),
        correlationId=correlation_id,
    )


@router.get(
    "",
    response_model=ApiResponseEnvelope[list[IncidentResponse]],
    summary="List emergency incidents with role-scoped filtering and pagination",
    status_code=status.HTTP_200_OK,
)
async def list_incidents(
    request: Request,
    status_filter: str | None = Query(
        default=None, alias="status", description="Filter by IncidentStatus"
    ),
    category: str | None = Query(default=None, description="Filter by emergency category"),
    governorate: str | None = Query(default=None, description="Filter by Jordanian governorate"),
    organization_id: uuid.UUID | None = Query(
        default=None, description="Filter by assigned organization"
    ),
    limit: int = Query(default=20, ge=1, le=100, description="Page limit"),
    offset: int = Query(default=0, ge=0, description="Page offset"),
    current_user: AuthenticatedUser = Depends(get_current_user_claims),
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[list[IncidentResponse]]:
    """Lists incidents scoped to the caller's authorized visibility."""
    correlation_id = getattr(request.state, "correlation_id", "inc-list")
    incidents, total = await IncidentService.list_incidents(
        caller=current_user,
        status=status_filter,
        category=category,
        governorate=governorate,
        organization_id=organization_id,
        limit=limit,
        offset=offset,
        db=db,
    )
    return ApiResponseEnvelope(
        success=True,
        data=[IncidentService.to_incident_response(inc) for inc in incidents],
        correlationId=correlation_id,
        meta={"total": total, "limit": limit, "offset": offset},
    )


@router.post(
    "/{incident_id}/review",
    response_model=ApiResponseEnvelope[IncidentResponse],
    summary="Dispatcher review intake workflow (START_REVIEW, APPROVE, REJECT)",
    status_code=status.HTTP_200_OK,
)
async def review_incident(
    incident_id: uuid.UUID,
    payload: ReviewIncidentRequest,
    request: Request,
    current_user: AuthenticatedUser = Depends(get_current_user_claims),
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[IncidentResponse]:
    """Triage and clinical review transition by an authorized dispatcher."""
    correlation_id = getattr(request.state, "correlation_id", "inc-rev")
    incident = await IncidentService.review_incident(
        incident_id=incident_id,
        action=payload.action,
        notes=payload.notes,
        severity_level=payload.severity_level,
        actor=current_user,
        db=db,
    )
    return ApiResponseEnvelope(
        success=True,
        data=IncidentService.to_incident_response(incident),
        correlationId=correlation_id,
    )


@router.post(
    "/{incident_id}/assign",
    response_model=ApiResponseEnvelope[IncidentResponse],
    summary="Assign approved incident with optimistic concurrency control",
    status_code=status.HTTP_200_OK,
)
async def assign_incident(
    incident_id: uuid.UUID,
    payload: AssignIncidentRequest,
    request: Request,
    current_user: AuthenticatedUser = Depends(get_current_user_claims),
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[IncidentResponse]:
    """Assigns an incident to an organization or responder unit with concurrency guard."""
    correlation_id = getattr(request.state, "correlation_id", "inc-assign")
    incident = await IncidentService.assign_incident(
        incident_id=incident_id,
        payload=payload,
        actor=current_user,
        db=db,
    )
    return ApiResponseEnvelope(
        success=True,
        data=IncidentService.to_incident_response(incident),
        correlationId=correlation_id,
    )


@router.post(
    "/{incident_id}/status",
    response_model=ApiResponseEnvelope[IncidentResponse],
    summary="Operational status transition along the validated incident lifecycle",
    status_code=status.HTTP_200_OK,
)
async def update_incident_status(
    incident_id: uuid.UUID,
    payload: UpdateIncidentStatusRequest,
    request: Request,
    current_user: AuthenticatedUser = Depends(get_current_user_claims),
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[IncidentResponse]:
    """Operational lifecycle progression (ACCEPTED -> EN_ROUTE -> ARRIVED -> IN_PROGRESS -> COMPLETED)."""
    correlation_id = getattr(request.state, "correlation_id", "inc-status")
    incident = await IncidentService.update_status(
        incident_id=incident_id,
        to_status=payload.to_status,
        notes=payload.notes,
        expected_version=payload.expected_version,
        actor=current_user,
        db=db,
    )
    return ApiResponseEnvelope(
        success=True,
        data=IncidentService.to_incident_response(incident),
        correlationId=correlation_id,
    )


@router.post(
    "/{incident_id}/cancel",
    response_model=ApiResponseEnvelope[IncidentResponse],
    summary="Cancel active incident with mandatory reason and caller audit trail",
    status_code=status.HTTP_200_OK,
)
async def cancel_incident(
    incident_id: uuid.UUID,
    payload: CancelIncidentRequest,
    request: Request,
    current_user: AuthenticatedUser = Depends(get_current_user_claims),
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[IncidentResponse]:
    """Cancels an active incident. Prohibits cancellation of terminal states."""
    correlation_id = getattr(request.state, "correlation_id", "inc-cancel")
    incident = await IncidentService.cancel_incident(
        incident_id=incident_id,
        reason=payload.reason,
        actor=current_user,
        db=db,
    )
    return ApiResponseEnvelope(
        success=True,
        data=IncidentService.to_incident_response(incident),
        correlationId=correlation_id,
    )
