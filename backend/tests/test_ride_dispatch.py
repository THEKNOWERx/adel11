"""On-demand medical transport (ride-hailing model) test suite.

Covers fare estimation, nearest-unit matching, sequential offers with timeout,
accept/decline, busy-unit exclusion, trip completion with cash fare, rating and
access control.
"""

import uuid
from datetime import UTC, datetime, timedelta

import pytest
from pydantic import ValidationError
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session

from app.core.errors import BadRequestException, ConflictException, ForbiddenException
from app.models.base import Base
from app.models.emergency import DutySession, IncidentAssignment, ResponderLocation
from app.models.identity import Organization, ResponderProfile, User
from app.permissions.rbac import AuthenticatedUser, SystemRole
from app.schemas.incidents import IncidentStatus
from app.schemas.rides import (
    CreateRideRequest,
    FareEstimateRequest,
    GeoPoint,
    RateRideRequest,
    ServiceType,
)
from app.services import ride_dispatch_service as rds
from app.services.incident_service import IncidentService
from app.services.ride_dispatch_service import RideDispatchService, estimate_fare

# Downtown Amman pickup, Jordan University Hospital drop-off
PICKUP = GeoPoint(latitude=31.9539, longitude=35.9106, label="Downtown Amman")
DROPOFF = GeoPoint(latitude=32.0160, longitude=35.8720, label="Jordan University Hospital")


def run_coroutine(coro):
    """Executes coroutine synchronously using stepping protocol without OS event loop."""
    stack = [coro]
    val = None
    exc = None
    while stack:
        top = stack[-1]
        try:
            if exc is not None:
                to_send = exc
                exc = None
                sub = top.throw(to_send)
            else:
                to_send = val
                val = None
                sub = top.send(to_send)
            if hasattr(sub, "send"):
                stack.append(sub)
            else:
                val = sub
        except StopIteration as e:
            stack.pop()
            val = e.value
            exc = None
        except Exception as e:
            stack.pop()
            exc = e
            val = None
    if exc:
        raise exc
    return val


class MockAsyncSession:
    def __init__(self, session: Session) -> None:
        self._session = session

    def add(self, obj: object) -> None:
        self._session.add(obj)

    async def flush(self) -> None:
        self._session.flush()

    async def commit(self) -> None:
        self._session.commit()

    async def refresh(self, obj: object) -> None:
        self._session.refresh(obj)

    async def execute(self, stmt: object) -> object:
        return self._session.execute(stmt)


@pytest.fixture
def db():
    engine = create_engine("sqlite:///:memory:", echo=False)
    Base.metadata.create_all(engine)
    with Session(engine) as session:
        yield MockAsyncSession(session)
    engine.dispose()


def _caller(user_id: uuid.UUID, role: SystemRole) -> AuthenticatedUser:
    return AuthenticatedUser(
        user_id=user_id, roles=[role.value], permissions=[], session_id=uuid.uuid4()
    )


def _citizen(db: MockAsyncSession, phone: str = "+962790000001") -> AuthenticatedUser:
    user = User(id=uuid.uuid4(), phone=phone, is_active=True, is_verified=True)
    db.add(user)
    run_coroutine(db.commit())
    return _caller(user.id, SystemRole.CITIZEN)


def _unit(
    db: MockAsyncSession,
    org: Organization,
    name: str,
    lat: float,
    lng: float,
    *,
    on_duty: bool = True,
    verified: bool = True,
    location_age_minutes: int = 0,
) -> tuple[AuthenticatedUser, ResponderProfile]:
    user = User(
        id=uuid.uuid4(),
        phone=f"+96278{uuid.uuid4().int % 10_000_000:07d}",
        is_active=True,
        is_verified=True,
    )
    db.add(user)
    profile = ResponderProfile(
        id=uuid.uuid4(),
        user_id=user.id,
        first_name=name,
        last_name="Unit",
        national_id_hash=f"hash-{uuid.uuid4().hex}",
        national_id_masked="******0000",
        profession="PARAMEDIC",
        license_number=f"JMA-{uuid.uuid4().hex[:10]}",
        is_on_duty=on_duty,
        operating_radius_meters=20000,
        verification_status="VERIFIED" if verified else "PENDING",
        vehicle_type="ALS_AMBULANCE",
        vehicle_plate="12-34567",
    )
    db.add(profile)
    now = datetime.now(UTC)
    session = DutySession(
        responder_profile_id=profile.id,
        organization_id=org.id,
        started_at=now - timedelta(hours=1),
        scheduled_end_at=now + timedelta(hours=7),
        status="ACTIVE",
        consent_granted=True,
        consent_recorded_at=now - timedelta(hours=1),
        operating_radius_meters=20000,
    )
    db.add(session)
    db.add(
        ResponderLocation(
            responder_profile_id=profile.id,
            latitude=lat,
            longitude=lng,
            geom=f"SRID=4326;POINT({lng} {lat})",
            accuracy_meters=5.0,
            recorded_at=now - timedelta(minutes=location_age_minutes),
        )
    )
    run_coroutine(db.commit())
    return _caller(user.id, SystemRole.VERIFIED_RESPONDER), profile


def _org(db: MockAsyncSession) -> Organization:
    org = Organization(
        id=uuid.uuid4(),
        name_ar="شركة إسعاف خاصة",
        name_en="Private Ambulance Co.",
        org_type="PRIVATE_AMBULANCE_COMPANY",
        code=f"PAC-{uuid.uuid4().hex[:6]}",
        is_active=True,
    )
    db.add(org)
    run_coroutine(db.commit())
    return org


def _transport_request(**overrides) -> CreateRideRequest:
    data = {
        "service_type": ServiceType.PATIENT_TRANSPORT,
        "pickup": PICKUP,
        "dropoff": DROPOFF,
        "notes": "Dialysis appointment, patient uses a wheelchair",
    }
    data.update(overrides)
    return CreateRideRequest(**data)


# --------------------------------------------------------------------------- pricing


def test_fare_respects_minimum_and_rounds_to_half_dinar():
    fare, breakdown = estimate_fare(ServiceType.PATIENT_TRANSPORT, 1.0)
    assert fare == 15.0  # minimum fare
    assert breakdown["minimum_jod"] == 15.0

    fare, _ = estimate_fare(ServiceType.EMERGENCY_AMBULANCE, 20.0)
    assert fare == 35.0  # 20 base + 20 * 0.75
    fare, _ = estimate_fare(ServiceType.PATIENT_TRANSPORT, 13.3)
    assert fare * 2 == int(fare * 2)  # half-dinar rounding


def test_transport_requires_dropoff_and_emergency_cannot_be_scheduled():
    with pytest.raises(ValidationError):
        FareEstimateRequest(service_type=ServiceType.PATIENT_TRANSPORT, pickup=PICKUP)
    with pytest.raises(ValidationError):
        CreateRideRequest(
            service_type=ServiceType.EMERGENCY_AMBULANCE,
            pickup=PICKUP,
            scheduled_for=datetime.now(UTC) + timedelta(hours=2),
        )
    with pytest.raises(ValidationError):
        GeoPoint(latitude=40.0, longitude=35.9)  # outside Jordan


def test_estimate_reports_available_units_and_eta(db):
    org = _org(db)
    _unit(db, org, "Near", 31.9600, 35.9100)
    _unit(db, org, "Offline", 31.9550, 35.9110, on_duty=False)
    _unit(db, org, "Stale", 31.9550, 35.9110, location_age_minutes=30)
    _unit(db, org, "Unverified", 31.9550, 35.9110, verified=False)

    est = run_coroutine(
        RideDispatchService.estimate(
            FareEstimateRequest(
                service_type=ServiceType.PATIENT_TRANSPORT, pickup=PICKUP, dropoff=DROPOFF
            ),
            db,
        )
    )
    assert est.available_units == 1
    assert est.nearest_unit_eta_minutes is not None and est.nearest_unit_eta_minutes >= 1
    assert est.trip_distance_km > 7
    assert est.estimated_fare_jod >= 15.0
    assert est.payment_method == "CASH"


# --------------------------------------------------------------------------- matching


def test_request_offers_nearest_unit_then_next_on_decline(db):
    org = _org(db)
    citizen = _citizen(db)
    near_caller, near = _unit(db, org, "Near", 31.9560, 35.9110)
    far_caller, far = _unit(db, org, "Far", 31.9900, 35.9300)

    incident, replay = run_coroutine(
        RideDispatchService.request_ride(_transport_request(), citizen, db)
    )
    assert not replay
    assert incident.status == IncidentStatus.APPROVED.value
    assert incident.is_simulated is True
    assert float(incident.estimated_fare_jod) >= 15.0

    near_offers = run_coroutine(RideDispatchService.list_offers(near_caller, db))
    assert len(near_offers) == 1
    assert run_coroutine(RideDispatchService.list_offers(far_caller, db)) == []

    run_coroutine(RideDispatchService.decline_offer(near_offers[0].offer_id, near_caller, db))
    far_offers = run_coroutine(RideDispatchService.list_offers(far_caller, db))
    assert len(far_offers) == 1
    assert far_offers[0].incident_id == incident.id
    assert far.id != near.id


def test_expired_offer_moves_to_next_unit(db):
    org = _org(db)
    citizen = _citizen(db)
    near_caller, near = _unit(db, org, "Near", 31.9560, 35.9110)
    far_caller, _ = _unit(db, org, "Far", 31.9900, 35.9300)

    incident, _ = run_coroutine(RideDispatchService.request_ride(_transport_request(), citizen, db))
    offer = run_coroutine(
        db.execute(
            select(IncidentAssignment).where(IncidentAssignment.responder_profile_id == near.id)
        )
    ).scalar_one()
    offer.offered_at = datetime.now(UTC) - timedelta(seconds=rds.OFFER_TTL_SECONDS + 5)
    run_coroutine(db.commit())

    with pytest.raises(ConflictException):
        run_coroutine(RideDispatchService.accept_offer(offer.id, near_caller, db))

    assert offer.assignment_status == "TIMED_OUT"
    far_offers = run_coroutine(RideDispatchService.list_offers(far_caller, db))
    assert [o.incident_id for o in far_offers] == [incident.id]


def test_full_trip_lifecycle_tracking_fare_and_rating(db):
    org = _org(db)
    citizen = _citizen(db)
    unit_caller, unit = _unit(db, org, "Omar", 31.9560, 35.9110)

    incident, _ = run_coroutine(RideDispatchService.request_ride(_transport_request(), citizen, db))
    tracking = run_coroutine(RideDispatchService.get_tracking(incident.id, citizen, db))
    assert tracking.phase == "SEARCHING"
    assert tracking.unit is None

    offer = run_coroutine(RideDispatchService.list_offers(unit_caller, db))[0]
    accepted = run_coroutine(RideDispatchService.accept_offer(offer.offer_id, unit_caller, db))
    assert accepted.status == IncidentStatus.ACCEPTED.value
    assert accepted.assigned_responder_id == unit.id
    assert accepted.assigned_organization_id == org.id

    tracking = run_coroutine(RideDispatchService.get_tracking(incident.id, citizen, db))
    assert tracking.phase == "MATCHED"
    assert tracking.unit is not None
    assert tracking.unit.vehicle_plate == "12-34567"
    assert tracking.unit.organization_name_en == "Private Ambulance Co."
    assert tracking.unit.display_name == "Omar U."
    assert tracking.eta_minutes is not None

    for status in (
        IncidentStatus.EN_ROUTE,
        IncidentStatus.ARRIVED,
        IncidentStatus.IN_PROGRESS,
        IncidentStatus.COMPLETED,
    ):
        run_coroutine(
            IncidentService.update_status(
                incident_id=incident.id,
                to_status=status,
                notes=None,
                expected_version=None,
                actor=unit_caller,
                db=db,
            )
        )

    tracking = run_coroutine(RideDispatchService.get_tracking(incident.id, citizen, db))
    assert tracking.phase == "COMPLETED"
    assert tracking.final_fare_jod == tracking.estimated_fare_jod

    rated = run_coroutine(
        RideDispatchService.rate_ride(
            incident.id, RateRideRequest(rating=5, comment="Fast and kind"), citizen, db
        )
    )
    assert rated.citizen_rating == 5
    with pytest.raises(ConflictException):
        run_coroutine(
            RideDispatchService.rate_ride(incident.id, RateRideRequest(rating=4), citizen, db)
        )


def test_busy_unit_is_not_offered_new_requests(db):
    org = _org(db)
    first = _citizen(db, "+962790000011")
    second = _citizen(db, "+962790000012")
    unit_caller, _ = _unit(db, org, "Solo", 31.9560, 35.9110)

    run_coroutine(RideDispatchService.request_ride(_transport_request(), first, db))
    offer = run_coroutine(RideDispatchService.list_offers(unit_caller, db))[0]
    run_coroutine(RideDispatchService.accept_offer(offer.offer_id, unit_caller, db))

    run_coroutine(RideDispatchService.request_ride(_transport_request(), second, db))
    assert run_coroutine(RideDispatchService.list_offers(unit_caller, db)) == []


def test_citizen_cannot_open_two_active_requests_and_cancel_withdraws_offer(db):
    org = _org(db)
    citizen = _citizen(db)
    unit_caller, _ = _unit(db, org, "Near", 31.9560, 35.9110)

    incident, _ = run_coroutine(RideDispatchService.request_ride(_transport_request(), citizen, db))
    with pytest.raises(ConflictException):
        run_coroutine(RideDispatchService.request_ride(_transport_request(), citizen, db))

    run_coroutine(
        IncidentService.cancel_incident(
            incident_id=incident.id, reason="Family is driving instead", actor=citizen, db=db
        )
    )
    assert run_coroutine(RideDispatchService.list_offers(unit_caller, db)) == []


def test_idempotent_request_replay(db):
    org = _org(db)
    citizen = _citizen(db)
    _unit(db, org, "Near", 31.9560, 35.9110)
    req = _transport_request(idempotency_key="ride-key-001")
    first, replay1 = run_coroutine(RideDispatchService.request_ride(req, citizen, db))
    second, replay2 = run_coroutine(RideDispatchService.request_ride(req, citizen, db))
    assert not replay1 and replay2
    assert first.id == second.id


def test_access_control_on_tracking_rating_and_offers(db):
    org = _org(db)
    owner = _citizen(db, "+962790000021")
    stranger = _citizen(db, "+962790000022")
    unit_caller, _ = _unit(db, org, "Near", 31.9560, 35.9110)
    other_caller, _ = _unit(db, org, "Other", 31.9900, 35.9300)

    incident, _ = run_coroutine(RideDispatchService.request_ride(_transport_request(), owner, db))
    with pytest.raises(ForbiddenException):
        run_coroutine(RideDispatchService.get_tracking(incident.id, stranger, db))
    with pytest.raises(BadRequestException):
        run_coroutine(
            RideDispatchService.rate_ride(incident.id, RateRideRequest(rating=3), owner, db)
        )

    offer = run_coroutine(RideDispatchService.list_offers(unit_caller, db))[0]
    with pytest.raises(Exception) as exc_info:
        run_coroutine(RideDispatchService.accept_offer(offer.offer_id, other_caller, db))
    assert "not found" in str(exc_info.value).lower()
    with pytest.raises(ForbiddenException):
        run_coroutine(RideDispatchService.list_offers(owner, db))

    # Before accepting, a unit that was only offered the trip cannot view tracking;
    # once it accepts, the assigned unit can follow the trip, while other units still cannot.
    with pytest.raises(ForbiddenException):
        run_coroutine(RideDispatchService.get_tracking(incident.id, unit_caller, db))
    run_coroutine(RideDispatchService.accept_offer(offer.offer_id, unit_caller, db))
    tracking = run_coroutine(RideDispatchService.get_tracking(incident.id, unit_caller, db))
    assert tracking.phase == "MATCHED"
    with pytest.raises(ForbiddenException):
        run_coroutine(RideDispatchService.get_tracking(incident.id, other_caller, db))
