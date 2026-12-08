"""On-demand medical transport API (ride-hailing style ambulance & patient transport).

Citizen:
- POST /api/v1/rides/estimate             Fare estimate, available units and nearest ETA.
- POST /api/v1/rides                      Request an ambulance / patient transport.
- GET  /api/v1/rides/{incident_id}        Live tracking (status, unit, location, ETA, fare).
- POST /api/v1/rides/{incident_id}/rate   Rate a completed trip (1-5).
  Cancellation uses POST /api/v1/incidents/{incident_id}/cancel.

Responder:
- GET  /api/v1/rides/offers/pending              Pending offers for the calling unit.
- POST /api/v1/rides/offers/{offer_id}/accept    Accept an offer.
- POST /api/v1/rides/offers/{offer_id}/decline   Decline an offer.
  Trip progress uses POST /api/v1/incidents/{incident_id}/status.
"""

import uuid

from fastapi import APIRouter, Depends, Header, Request, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db_session
from app.permissions.rbac import AuthenticatedUser, get_current_user_claims
from app.schemas.common import ApiResponseEnvelope
from app.schemas.rides import (
    CreateRideRequest,
    DispatchOfferResponse,
    FareEstimateRequest,
    FareEstimateResponse,
    RateRideRequest,
    RideTrackingResponse,
)
from app.services.ride_dispatch_service import RideDispatchService

router = APIRouter(prefix="/rides", tags=["On-Demand Medical Transport"])


def _cid(request: Request, default: str) -> str:
    return str(getattr(request.state, "correlation_id", default))


@router.post("/estimate", response_model=ApiResponseEnvelope[FareEstimateResponse])
async def estimate_ride(
    payload: FareEstimateRequest,
    request: Request,
    current_user: AuthenticatedUser = Depends(get_current_user_claims),
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[FareEstimateResponse]:
    estimate = await RideDispatchService.estimate(payload, db)
    return ApiResponseEnvelope(success=True, data=estimate, correlationId=_cid(request, "ride-est"))


@router.post(
    "",
    response_model=ApiResponseEnvelope[RideTrackingResponse],
    status_code=status.HTTP_201_CREATED,
)
async def request_ride(
    payload: CreateRideRequest,
    request: Request,
    response: Response,
    x_idempotency_key: str | None = Header(default=None, alias="X-Idempotency-Key"),
    current_user: AuthenticatedUser = Depends(get_current_user_claims),
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[RideTrackingResponse]:
    if x_idempotency_key:
        payload.idempotency_key = x_idempotency_key
    incident, is_replay = await RideDispatchService.request_ride(payload, current_user, db)
    if is_replay:
        response.status_code = status.HTTP_200_OK
        response.headers["X-Idempotent-Replay"] = "true"
    tracking = await RideDispatchService.get_tracking(incident.id, current_user, db)
    return ApiResponseEnvelope(success=True, data=tracking, correlationId=_cid(request, "ride-req"))


@router.get("/offers/pending", response_model=ApiResponseEnvelope[list[DispatchOfferResponse]])
async def pending_offers(
    request: Request,
    current_user: AuthenticatedUser = Depends(get_current_user_claims),
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[list[DispatchOfferResponse]]:
    offers = await RideDispatchService.list_offers(current_user, db)
    return ApiResponseEnvelope(success=True, data=offers, correlationId=_cid(request, "ride-off"))


@router.post("/offers/{offer_id}/accept", response_model=ApiResponseEnvelope[RideTrackingResponse])
async def accept_offer(
    offer_id: uuid.UUID,
    request: Request,
    current_user: AuthenticatedUser = Depends(get_current_user_claims),
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[RideTrackingResponse]:
    incident = await RideDispatchService.accept_offer(offer_id, current_user, db)
    tracking = await RideDispatchService.to_tracking(incident, db)
    return ApiResponseEnvelope(success=True, data=tracking, correlationId=_cid(request, "ride-acc"))


@router.post("/offers/{offer_id}/decline", response_model=ApiResponseEnvelope[dict[str, str]])
async def decline_offer(
    offer_id: uuid.UUID,
    request: Request,
    current_user: AuthenticatedUser = Depends(get_current_user_claims),
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[dict[str, str]]:
    await RideDispatchService.decline_offer(offer_id, current_user, db)
    return ApiResponseEnvelope(
        success=True, data={"status": "DECLINED"}, correlationId=_cid(request, "ride-dec")
    )


@router.get("/{incident_id}", response_model=ApiResponseEnvelope[RideTrackingResponse])
async def track_ride(
    incident_id: uuid.UUID,
    request: Request,
    current_user: AuthenticatedUser = Depends(get_current_user_claims),
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[RideTrackingResponse]:
    tracking = await RideDispatchService.get_tracking(incident_id, current_user, db)
    return ApiResponseEnvelope(success=True, data=tracking, correlationId=_cid(request, "ride-trk"))


@router.post("/{incident_id}/rate", response_model=ApiResponseEnvelope[RideTrackingResponse])
async def rate_ride(
    incident_id: uuid.UUID,
    payload: RateRideRequest,
    request: Request,
    current_user: AuthenticatedUser = Depends(get_current_user_claims),
    db: AsyncSession = Depends(get_db_session),
) -> ApiResponseEnvelope[RideTrackingResponse]:
    incident = await RideDispatchService.rate_ride(incident_id, payload, current_user, db)
    tracking = await RideDispatchService.to_tracking(incident, db)
    return ApiResponseEnvelope(
        success=True, data=tracking, correlationId=_cid(request, "ride-rate")
    )
