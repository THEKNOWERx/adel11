"""On-demand medical transport dispatch (ride-hailing model) for MED-RESCUE Jordan.

Flow:
1. Citizen requests an estimate, then a ride (EMERGENCY_AMBULANCE or PATIENT_TRANSPORT).
2. The request is auto-approved for matching and offered to the nearest available,
   verified, on-duty unit. Offers are sequential and expire after OFFER_TTL_SECONDS,
   after which the next-nearest unit receives the offer.
3. The unit accepts (ASSIGNED -> ACCEPTED) and progresses the trip through the
   existing incident lifecycle (EN_ROUTE -> ARRIVED -> IN_PROGRESS -> COMPLETED).
4. The citizen tracks the unit live and rates the service when completed.

Safety: requests remain in controlled simulation mode (is_simulated=True) and the
citizen apps keep the 911 call action visible; this does not replace Civil Defense.
"""

import uuid
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta

from sqlalchemy import select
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
    DutySession,
    Incident,
    IncidentAssignment,
    IncidentLocation,
    IncidentStatusHistory,
    ResponderLocation,
)
from app.models.identity import Organization, ResponderProfile
from app.models.system import AuditLog
from app.permissions.rbac import AuthenticatedUser, SystemRole
from app.schemas.incidents import IncidentStatus
from app.schemas.rides import (
    AssignedUnit,
    CreateRideRequest,
    DispatchOfferResponse,
    FareEstimateRequest,
    FareEstimateResponse,
    GeoPoint,
    OfferStatus,
    RateRideRequest,
    RideTrackingResponse,
    ServiceType,
)
from app.services.facility_service import haversine_distance_km

OFFER_TTL_SECONDS = 30
LOCATION_FRESHNESS_MINUTES = 10
ROAD_DISTANCE_FACTOR = 1.3  # straight-line -> approximate road distance
MAX_SEARCH_RADIUS_KM = 25.0

# Average urban speeds used for ETA estimates
AVERAGE_SPEED_KMH: dict[ServiceType, float] = {
    ServiceType.EMERGENCY_AMBULANCE: 45.0,
    ServiceType.PATIENT_TRANSPORT: 35.0,
}


@dataclass(frozen=True)
class FareTariff:
    base_jod: float
    per_km_jod: float
    minimum_jod: float


TARIFFS: dict[ServiceType, FareTariff] = {
    ServiceType.EMERGENCY_AMBULANCE: FareTariff(base_jod=20.0, per_km_jod=0.75, minimum_jod=25.0),
    ServiceType.PATIENT_TRANSPORT: FareTariff(base_jod=12.0, per_km_jod=0.5, minimum_jod=15.0),
}

ACTIVE_TRIP_STATUSES = {
    IncidentStatus.ASSIGNED.value,
    IncidentStatus.ACCEPTED.value,
    IncidentStatus.EN_ROUTE.value,
    IncidentStatus.ARRIVED.value,
    IncidentStatus.IN_PROGRESS.value,
}

PHASE_BY_STATUS = {
    IncidentStatus.SUBMITTED.value: "SEARCHING",
    IncidentStatus.PENDING_REVIEW.value: "SEARCHING",
    IncidentStatus.UNDER_REVIEW.value: "SEARCHING",
    IncidentStatus.APPROVED.value: "SEARCHING",
    IncidentStatus.ASSIGNED.value: "MATCHED",
    IncidentStatus.ACCEPTED.value: "MATCHED",
    IncidentStatus.EN_ROUTE.value: "ARRIVING",
    IncidentStatus.ARRIVED.value: "ARRIVED",
    IncidentStatus.IN_PROGRESS.value: "ON_TRIP",
    IncidentStatus.COMPLETED.value: "COMPLETED",
    IncidentStatus.CANCELLED.value: "CANCELLED",
    IncidentStatus.REJECTED.value: "REJECTED",
}


def _utc(dt: datetime | None) -> datetime | None:
    if dt is None:
        return None
    return dt if dt.tzinfo else dt.replace(tzinfo=UTC)


def _round_half_jod(value: float) -> float:
    return round(value * 2) / 2


def road_distance_km(a_lat: float, a_lng: float, b_lat: float, b_lng: float) -> float:
    return round(haversine_distance_km(a_lat, a_lng, b_lat, b_lng) * ROAD_DISTANCE_FACTOR, 2)


def estimate_fare(
    service_type: ServiceType, trip_distance_km: float
) -> tuple[float, dict[str, float]]:
    """Returns (fare, breakdown) in JOD, rounded to the nearest half dinar."""
    tariff = TARIFFS[service_type]
    distance_charge = round(trip_distance_km * tariff.per_km_jod, 2)
    raw = tariff.base_jod + distance_charge
    fare = _round_half_jod(max(raw, tariff.minimum_jod))
    return fare, {
        "base_jod": tariff.base_jod,
        "distance_jod": distance_charge,
        "minimum_jod": tariff.minimum_jod,
    }


def eta_minutes(service_type: ServiceType, distance_km: float) -> int:
    speed = AVERAGE_SPEED_KMH[service_type]
    return max(1, round(distance_km / speed * 60))


@dataclass
class _Candidate:
    profile: ResponderProfile
    location: ResponderLocation
    distance_km: float


class RideDispatchService:
    """Marketplace-style matching between citizens and ambulance/transport units."""

    # ------------------------------------------------------------------ estimates
    @classmethod
    async def estimate(cls, payload: FareEstimateRequest, db: AsyncSession) -> FareEstimateResponse:
        trip_km = cls._trip_distance(payload.pickup, payload.dropoff)
        fare, breakdown = estimate_fare(payload.service_type, trip_km)
        candidates = await cls._find_candidates(
            payload.pickup.latitude, payload.pickup.longitude, set(), db
        )
        nearest_eta = (
            eta_minutes(payload.service_type, candidates[0].distance_km) if candidates else None
        )
        return FareEstimateResponse(
            service_type=payload.service_type,
            trip_distance_km=trip_km,
            estimated_fare_jod=fare,
            fare_breakdown=breakdown,
            available_units=len(candidates),
            nearest_unit_eta_minutes=nearest_eta,
        )

    # ------------------------------------------------------------------ citizen
    @classmethod
    async def request_ride(
        cls, payload: CreateRideRequest, citizen: AuthenticatedUser, db: AsyncSession
    ) -> tuple[Incident, bool]:
        """Creates a ride request and immediately offers it to the nearest unit."""
        if payload.idempotency_key:
            existing = (
                await db.execute(
                    select(Incident).where(Incident.idempotency_key == payload.idempotency_key)
                )
            ).scalar_one_or_none()
            if existing:
                if existing.citizen_user_id != citizen.user_id:
                    raise ConflictException("Idempotency key already used.")
                return existing, True

        active = (
            (
                await db.execute(
                    select(Incident).where(
                        Incident.citizen_user_id == citizen.user_id,
                        Incident.status.in_(
                            [IncidentStatus.APPROVED.value, *sorted(ACTIVE_TRIP_STATUSES)]
                        ),
                    )
                )
            )
            .scalars()
            .first()
        )
        if active is not None:
            raise ConflictException(
                "You already have an active request. Cancel it before requesting another.",
                code=AppErrorCode.CONFLICT,
                details={"active_incident_id": str(active.id)},
            )

        trip_km = cls._trip_distance(payload.pickup, payload.dropoff)
        fare, _ = estimate_fare(payload.service_type, trip_km)
        is_emergency = payload.service_type == ServiceType.EMERGENCY_AMBULANCE

        incident = Incident(
            idempotency_key=payload.idempotency_key or f"ride-{uuid.uuid4().hex}",
            reporter_id=citizen.user_id,
            citizen_user_id=citizen.user_id,
            status=IncidentStatus.APPROVED.value,
            category=payload.category.value,
            description=payload.notes,
            governorate=payload.governorate,
            source="AUTHORIZED_SERVICE_REQUEST",
            severity_level="ESI_2" if is_emergency else "ESI_5",
            version=1,
            is_simulated=True,
            service_type=payload.service_type.value,
            dropoff_latitude=payload.dropoff.latitude if payload.dropoff else None,
            dropoff_longitude=payload.dropoff.longitude if payload.dropoff else None,
            dropoff_label=payload.dropoff.label if payload.dropoff else None,
            scheduled_for=payload.scheduled_for,
            trip_distance_km=trip_km,
            estimated_fare_jod=fare,
            payment_method="CASH",
        )
        db.add(incident)
        await db.flush()

        db.add(
            IncidentLocation(
                incident_id=incident.id,
                latitude=payload.pickup.latitude,
                longitude=payload.pickup.longitude,
                geom=f"SRID=4326;POINT({payload.pickup.longitude} {payload.pickup.latitude})",
                accuracy_meters=10.0,
                landmark_ar=payload.pickup.label or f"{payload.governorate} - موقع الطلب",
            )
        )
        for from_status, to_status, reason in (
            (None, IncidentStatus.SUBMITTED.value, "On-demand medical transport request"),
            (
                IncidentStatus.SUBMITTED.value,
                IncidentStatus.APPROVED.value,
                "Auto-approved for marketplace matching",
            ),
        ):
            db.add(
                IncidentStatusHistory(
                    incident_id=incident.id,
                    from_status=from_status,
                    to_status=to_status,
                    changed_by_user_id=citizen.user_id,
                    reason=reason,
                )
            )
        db.add(
            AuditLog(
                actor_user_id=citizen.user_id,
                actor_role="citizen",
                action="ride:request",
                resource_type="incident",
                resource_id=str(incident.id),
                old_state=None,
                new_state={
                    "service_type": payload.service_type.value,
                    "estimated_fare_jod": fare,
                    "trip_distance_km": trip_km,
                },
                correlation_id=f"ride-req-{incident.id}",
                ip_address_hash="internal-gateway",
            )
        )
        await db.commit()

        await cls.advance_matching(incident.id, db)
        await db.refresh(incident)
        return incident, False

    @classmethod
    async def get_tracking(
        cls, incident_id: uuid.UUID, caller: AuthenticatedUser, db: AsyncSession
    ) -> RideTrackingResponse:
        await cls.advance_matching(incident_id, db)
        incident = await cls._load_incident(incident_id, db)
        if not await cls._is_assigned_responder(incident, caller, db):
            cls._ensure_owner_or_staff(incident, caller)
        return await cls.to_tracking(incident, db)

    @classmethod
    async def rate_ride(
        cls,
        incident_id: uuid.UUID,
        payload: RateRideRequest,
        caller: AuthenticatedUser,
        db: AsyncSession,
    ) -> Incident:
        incident = await cls._load_incident(incident_id, db)
        if incident.citizen_user_id != caller.user_id:
            raise ForbiddenException("Only the requesting citizen can rate this service.")
        if incident.status != IncidentStatus.COMPLETED.value:
            raise BadRequestException(
                "Only completed trips can be rated.", code=AppErrorCode.INVALID_STATUS_TRANSITION
            )
        if incident.citizen_rating is not None:
            raise ConflictException("This trip has already been rated.")
        incident.citizen_rating = payload.rating
        incident.citizen_rating_comment = payload.comment
        db.add(
            AuditLog(
                actor_user_id=caller.user_id,
                actor_role="citizen",
                action="ride:rate",
                resource_type="incident",
                resource_id=str(incident.id),
                old_state=None,
                new_state={"rating": payload.rating},
                correlation_id=f"ride-rate-{incident.id}",
                ip_address_hash="internal-gateway",
            )
        )
        await db.commit()
        await db.refresh(incident)
        return incident

    # ------------------------------------------------------------------ responder
    @classmethod
    async def list_offers(
        cls, caller: AuthenticatedUser, db: AsyncSession
    ) -> list[DispatchOfferResponse]:
        profile = await cls._caller_profile(caller, db)
        offers = (
            (
                await db.execute(
                    select(IncidentAssignment)
                    .options(
                        selectinload(IncidentAssignment.incident).selectinload(Incident.location)
                    )
                    .where(
                        IncidentAssignment.responder_profile_id == profile.id,
                        IncidentAssignment.assignment_status == OfferStatus.OFFERED.value,
                    )
                )
            )
            .scalars()
            .all()
        )

        now = datetime.now(UTC)
        result: list[DispatchOfferResponse] = []
        for offer in offers:
            offered_at = _utc(offer.offered_at) or now
            expires_at = offered_at + timedelta(seconds=OFFER_TTL_SECONDS)
            inc = offer.incident
            if expires_at <= now or inc.status != IncidentStatus.APPROVED.value:
                await cls.advance_matching(offer.incident_id, db)
                continue
            result.append(
                DispatchOfferResponse(
                    offer_id=offer.id,
                    incident_id=inc.id,
                    service_type=ServiceType(inc.service_type),
                    category=inc.category,
                    pickup=cls._pickup(inc),
                    dropoff=cls._dropoff(inc),
                    distance_to_pickup_km=round(offer.distance_meters_at_offer / 1000, 2),
                    trip_distance_km=cls._float(inc.trip_distance_km),
                    estimated_fare_jod=cls._float(inc.estimated_fare_jod),
                    offered_at=offered_at,
                    expires_at=expires_at,
                    notes=inc.description,
                )
            )
        return result

    @classmethod
    async def accept_offer(
        cls, offer_id: uuid.UUID, caller: AuthenticatedUser, db: AsyncSession
    ) -> Incident:
        profile = await cls._caller_profile(caller, db)
        offer = await cls._load_offer(offer_id, profile.id, db)
        now = datetime.now(UTC)

        if offer.assignment_status != OfferStatus.OFFERED.value:
            raise ConflictException("This offer is no longer available.")
        if (_utc(offer.offered_at) or now) + timedelta(seconds=OFFER_TTL_SECONDS) <= now:
            await cls.advance_matching(offer.incident_id, db)
            raise ConflictException("This offer has expired.")

        incident = await cls._load_incident(offer.incident_id, db)
        if incident.status != IncidentStatus.APPROVED.value:
            raise ConflictException("This request has already been matched or cancelled.")
        if await cls._is_busy(profile.id, db):
            raise ConflictException("Finish your current trip before accepting a new one.")

        session = await cls._active_duty_session(profile.id, db)
        offer.assignment_status = OfferStatus.ACCEPTED.value
        offer.responded_at = now
        incident.assigned_responder_id = profile.id
        if session is not None:
            incident.assigned_organization_id = session.organization_id
        incident.status = IncidentStatus.ACCEPTED.value
        incident.version += 1

        for from_status, to_status in (
            (IncidentStatus.APPROVED.value, IncidentStatus.ASSIGNED.value),
            (IncidentStatus.ASSIGNED.value, IncidentStatus.ACCEPTED.value),
        ):
            db.add(
                IncidentStatusHistory(
                    incident_id=incident.id,
                    from_status=from_status,
                    to_status=to_status,
                    changed_by_user_id=caller.user_id,
                    reason="Unit accepted marketplace offer",
                )
            )
        db.add(
            AuditLog(
                actor_user_id=caller.user_id,
                actor_role="responder",
                action="ride:accept",
                resource_type="incident",
                resource_id=str(incident.id),
                old_state={"status": IncidentStatus.APPROVED.value},
                new_state={
                    "status": IncidentStatus.ACCEPTED.value,
                    "responder_profile_id": str(profile.id),
                },
                correlation_id=f"ride-acc-{incident.id}",
                ip_address_hash="internal-gateway",
            )
        )
        await db.commit()
        await db.refresh(incident)
        return incident

    @classmethod
    async def decline_offer(
        cls, offer_id: uuid.UUID, caller: AuthenticatedUser, db: AsyncSession
    ) -> None:
        profile = await cls._caller_profile(caller, db)
        offer = await cls._load_offer(offer_id, profile.id, db)
        if offer.assignment_status != OfferStatus.OFFERED.value:
            raise ConflictException("This offer is no longer available.")
        offer.assignment_status = OfferStatus.DECLINED.value
        offer.responded_at = datetime.now(UTC)
        await db.commit()
        await cls.advance_matching(offer.incident_id, db)

    # ------------------------------------------------------------------ matching
    @classmethod
    async def advance_matching(cls, incident_id: uuid.UUID, db: AsyncSession) -> None:
        """Expires stale offers and offers the request to the next-nearest available unit."""
        incident = (
            await db.execute(
                select(Incident)
                .options(selectinload(Incident.location), selectinload(Incident.assignments))
                .where(Incident.id == incident_id)
            )
        ).scalar_one_or_none()
        if incident is None or incident.location is None:
            return

        now = datetime.now(UTC)
        changed = False
        if incident.status != IncidentStatus.APPROVED.value:
            # No longer searching: withdraw any outstanding offers
            for offer in incident.assignments:
                if offer.assignment_status == OfferStatus.OFFERED.value:
                    offer.assignment_status = OfferStatus.CANCELLED.value
                    changed = True
            if changed:
                await db.commit()
            return

        for offer in incident.assignments:
            if offer.assignment_status != OfferStatus.OFFERED.value:
                continue
            if (_utc(offer.offered_at) or now) + timedelta(seconds=OFFER_TTL_SECONDS) > now:
                return  # a live offer is pending
            offer.assignment_status = OfferStatus.TIMED_OUT.value
            offer.responded_at = now
            changed = True

        already_offered = {a.responder_profile_id for a in incident.assignments}
        candidates = await cls._find_candidates(
            float(incident.location.latitude),
            float(incident.location.longitude),
            already_offered,
            db,
        )
        if candidates:
            best = candidates[0]
            db.add(
                IncidentAssignment(
                    incident_id=incident.id,
                    responder_profile_id=best.profile.id,
                    assignment_status=OfferStatus.OFFERED.value,
                    offered_at=now,
                    distance_meters_at_offer=int(best.distance_km * 1000),
                )
            )
            changed = True
        if changed:
            await db.commit()

    @classmethod
    async def _find_candidates(
        cls,
        lat: float,
        lng: float,
        exclude: set[uuid.UUID],
        db: AsyncSession,
    ) -> list[_Candidate]:
        profiles = (
            (
                await db.execute(
                    select(ResponderProfile).where(
                        ResponderProfile.is_on_duty.is_(True),
                        ResponderProfile.verification_status == "VERIFIED",
                    )
                )
            )
            .scalars()
            .all()
        )

        fresh_after = datetime.now(UTC) - timedelta(minutes=LOCATION_FRESHNESS_MINUTES)
        candidates: list[_Candidate] = []
        for profile in profiles:
            if profile.id in exclude or await cls._is_busy(profile.id, db):
                continue
            location = (
                await db.execute(
                    select(ResponderLocation)
                    .where(ResponderLocation.responder_profile_id == profile.id)
                    .order_by(ResponderLocation.recorded_at.desc())
                    .limit(1)
                )
            ).scalar_one_or_none()
            if location is None or (_utc(location.recorded_at) or fresh_after) < fresh_after:
                continue
            distance = road_distance_km(
                lat, lng, float(location.latitude), float(location.longitude)
            )
            radius_km = min(profile.operating_radius_meters / 1000, MAX_SEARCH_RADIUS_KM)
            if distance > radius_km:
                continue
            candidates.append(_Candidate(profile=profile, location=location, distance_km=distance))
        candidates.sort(key=lambda c: c.distance_km)
        return candidates

    # ------------------------------------------------------------------ mapping
    @classmethod
    async def to_tracking(cls, incident: Incident, db: AsyncSession) -> RideTrackingResponse:
        service_type = ServiceType(incident.service_type)
        unit: AssignedUnit | None = None
        eta: int | None = None
        pickup = cls._pickup(incident)
        dropoff = cls._dropoff(incident)

        if incident.assigned_responder_id is not None:
            profile = (
                await db.execute(
                    select(ResponderProfile).where(
                        ResponderProfile.id == incident.assigned_responder_id
                    )
                )
            ).scalar_one_or_none()
            if profile is not None:
                location = (
                    await db.execute(
                        select(ResponderLocation)
                        .where(ResponderLocation.responder_profile_id == profile.id)
                        .order_by(ResponderLocation.recorded_at.desc())
                        .limit(1)
                    )
                ).scalar_one_or_none()
                org: Organization | None = None
                if incident.assigned_organization_id is not None:
                    org = (
                        await db.execute(
                            select(Organization).where(
                                Organization.id == incident.assigned_organization_id
                            )
                        )
                    ).scalar_one_or_none()
                unit = AssignedUnit(
                    responder_profile_id=profile.id,
                    display_name=f"{profile.first_name} {profile.last_name[:1]}.",
                    profession=profile.profession,
                    vehicle_type=profile.vehicle_type,
                    vehicle_plate=profile.vehicle_plate,
                    organization_name_ar=org.name_ar if org else None,
                    organization_name_en=org.name_en if org else None,
                    latitude=float(location.latitude) if location else None,
                    longitude=float(location.longitude) if location else None,
                    location_updated_at=_utc(location.recorded_at) if location else None,
                )
                if location is not None:
                    target = pickup
                    if incident.status == IncidentStatus.IN_PROGRESS.value and dropoff:
                        target = dropoff
                    if incident.status in {
                        IncidentStatus.ASSIGNED.value,
                        IncidentStatus.ACCEPTED.value,
                        IncidentStatus.EN_ROUTE.value,
                        IncidentStatus.IN_PROGRESS.value,
                    }:
                        eta = eta_minutes(
                            service_type,
                            road_distance_km(
                                float(location.latitude),
                                float(location.longitude),
                                target.latitude,
                                target.longitude,
                            ),
                        )

        return RideTrackingResponse(
            incident_id=incident.id,
            status=incident.status,
            phase=PHASE_BY_STATUS.get(incident.status, "SEARCHING"),
            service_type=service_type,
            pickup=pickup,
            dropoff=dropoff,
            scheduled_for=_utc(incident.scheduled_for),
            trip_distance_km=cls._float(incident.trip_distance_km),
            estimated_fare_jod=cls._float(incident.estimated_fare_jod),
            final_fare_jod=cls._float(incident.final_fare_jod),
            payment_method=incident.payment_method,
            eta_minutes=eta,
            unit=unit,
            citizen_rating=incident.citizen_rating,
            created_at=_utc(incident.created_at) or datetime.now(UTC),
            version=incident.version,
            is_simulated=incident.is_simulated,
        )

    # ------------------------------------------------------------------ helpers
    @staticmethod
    def _float(value: object) -> float | None:
        return float(value) if value is not None else None  # type: ignore[arg-type]

    @staticmethod
    def _trip_distance(pickup: GeoPoint, dropoff: GeoPoint | None) -> float:
        if dropoff is None:
            return 0.0
        return road_distance_km(
            pickup.latitude, pickup.longitude, dropoff.latitude, dropoff.longitude
        )

    @staticmethod
    def _pickup(incident: Incident) -> GeoPoint:
        loc = incident.location
        return GeoPoint(
            latitude=float(loc.latitude) if loc else 31.9539,
            longitude=float(loc.longitude) if loc else 35.9106,
            label=loc.landmark_ar if loc else None,
        )

    @staticmethod
    def _dropoff(incident: Incident) -> GeoPoint | None:
        if incident.dropoff_latitude is None or incident.dropoff_longitude is None:
            return None
        return GeoPoint(
            latitude=float(incident.dropoff_latitude),
            longitude=float(incident.dropoff_longitude),
            label=incident.dropoff_label,
        )

    @staticmethod
    def _ensure_owner_or_staff(incident: Incident, caller: AuthenticatedUser) -> None:
        if caller.has_any_role(SystemRole.SYSTEM_ADMIN, SystemRole.DISPATCHER):
            return
        if incident.citizen_user_id == caller.user_id:
            return
        raise ForbiddenException(
            "You are not authorized to view this request.",
            code=AppErrorCode.IDOR_ACCESS_DENIED,
        )

    @staticmethod
    async def _load_incident(incident_id: uuid.UUID, db: AsyncSession) -> Incident:
        incident = (
            await db.execute(
                select(Incident)
                .options(selectinload(Incident.location))
                .where(Incident.id == incident_id)
            )
        ).scalar_one_or_none()
        if incident is None:
            raise NotFoundException(
                f"Request '{incident_id}' not found.", code=AppErrorCode.NOT_FOUND
            )
        return incident

    @staticmethod
    async def _load_offer(
        offer_id: uuid.UUID, profile_id: uuid.UUID, db: AsyncSession
    ) -> IncidentAssignment:
        offer = (
            await db.execute(select(IncidentAssignment).where(IncidentAssignment.id == offer_id))
        ).scalar_one_or_none()
        if offer is None or offer.responder_profile_id != profile_id:
            raise NotFoundException("Offer not found.", code=AppErrorCode.NOT_FOUND)
        return offer

    @staticmethod
    async def _is_assigned_responder(
        incident: Incident, caller: AuthenticatedUser, db: AsyncSession
    ) -> bool:
        if incident.assigned_responder_id is None:
            return False
        profile_user_id = (
            await db.execute(
                select(ResponderProfile.user_id).where(
                    ResponderProfile.id == incident.assigned_responder_id
                )
            )
        ).scalar_one_or_none()
        return profile_user_id is not None and profile_user_id == caller.user_id

    @staticmethod
    async def _caller_profile(caller: AuthenticatedUser, db: AsyncSession) -> ResponderProfile:
        profile = (
            await db.execute(
                select(ResponderProfile).where(ResponderProfile.user_id == caller.user_id)
            )
        ).scalar_one_or_none()
        if profile is None or profile.verification_status != "VERIFIED":
            raise ForbiddenException("Only verified responders can handle transport offers.")
        return profile

    @staticmethod
    async def _active_duty_session(profile_id: uuid.UUID, db: AsyncSession) -> DutySession | None:
        return (
            (
                await db.execute(
                    select(DutySession).where(
                        DutySession.responder_profile_id == profile_id,
                        DutySession.status == "ACTIVE",
                    )
                )
            )
            .scalars()
            .first()
        )

    @staticmethod
    async def _is_busy(profile_id: uuid.UUID, db: AsyncSession) -> bool:
        busy = (
            await db.execute(
                select(Incident.id).where(
                    Incident.assigned_responder_id == profile_id,
                    Incident.status.in_(sorted(ACTIVE_TRIP_STATUSES)),
                )
            )
        ).first()
        return busy is not None
