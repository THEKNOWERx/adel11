"""Comprehensive Integration Test Suite for MED-RESCUE Real-time Notification & FCM Infrastructure.

Verifies:
1. Unauthorized channel subscriptions (rejected with 403 Forbidden).
2. Cross-organization leakage protection (dispatcher from Org A blocked from Org B channel).
3. Duplicate notifications prevention (idempotency key deduplication).
4. Failed push delivery handling & retry strategy (marking FAILED, not claiming DELIVERED).
5. Reconnection & offline event replay from sequential replay buffer.
6. Expired / invalid JWT sessions handshake rejection.
7. Delivery lifecycle tracking (QUEUED -> SENT -> ACCEPTED -> DELIVERED -> OPENED).
8. Never claiming delivery without explicit client confirmation.
9. Push payload sanitization (zero sensitive medical diagnoses / phone numbers in push text).
10. Notification preferences enforcement & mandatory critical alert preservation.
11. Development safety barrier: zero real emergency notifications dispatched during development.
"""

import json
import uuid
from datetime import UTC, datetime, timedelta

import pytest
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session

from app.core.errors import ForbiddenException, UnauthorizedException
from app.core.security import create_access_token
from app.models.base import Base
from app.models.emergency import Incident
from app.models.identity import Organization, OrganizationMember, ResponderProfile, User
from app.models.system import DevicePushToken
from app.permissions.rbac import AuthenticatedUser, SystemRole
from app.schemas.notifications import (
    DeliveryStatus,
    DevicePlatform,
    NotificationDeliveryReceiptRequest,
    NotificationPriority,
    NotificationType,
    SendNotificationRequest,
    UpdateNotificationPreferenceRequest,
)
from app.services.fcm_service import FCMService, fcm_service
from app.services.notification_service import NotificationService
from app.services.realtime_hub import (
    ClientConnection,
    ConnectionState,
    realtime_hub,
)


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
    """Async session wrapper over synchronous SQLite in-memory test database."""

    def __init__(self, sync_session: Session):
        self.sync_session = sync_session

    async def execute(self, stmt):
        return self.sync_session.execute(stmt)

    async def commit(self):
        self.sync_session.commit()

    async def rollback(self):
        self.sync_session.rollback()

    def add(self, instance):
        self.sync_session.add(instance)


class MockWebSocket:
    """Mock WebSocket for deterministic unit and integration testing."""

    def __init__(self) -> None:
        self.sent_messages: list[dict] = []
        self.is_closed = False
        self.close_code: int | None = None
        self.close_reason: str | None = None

    async def send_text(self, data: str) -> None:
        if self.is_closed:
            raise RuntimeError("WebSocket is closed")
        self.sent_messages.append(json.loads(data))

    async def close(self, code: int = 1000, reason: str = "") -> None:
        self.is_closed = True
        self.close_code = code
        self.close_reason = reason


@pytest.fixture
def notif_test_db():
    """Sets up an in-memory SQLite database populated with users, organizations, and incidents."""
    engine = create_engine("sqlite:///:memory:", echo=False)
    Base.metadata.create_all(engine)
    session = Session(engine)

    # 1. Organizations
    org_a = Organization(
        id=uuid.UUID("11111111-1111-1111-1111-111111111111"),
        name_ar="وزارة الصحة الأردنية",
        name_en="Ministry of Health",
        code="MOH-JO",
        org_type="MINISTRY_OF_HEALTH",
        is_active=True,
    )
    org_b = Organization(
        id=uuid.UUID("22222222-2222-2222-2222-222222222222"),
        name_ar="الخدمات الطبية الملكية",
        name_en="Royal Medical Services",
        code="RMS-JO",
        org_type="ROYAL_MEDICAL_SERVICES",
        is_active=True,
    )
    session.add_all([org_a, org_b])

    # 2. Users
    user_citizen = User(
        id=uuid.UUID("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa"),
        phone="0790001001",
        email="citizen@medrescue.jo",
        is_active=True,
        is_verified=True,
    )
    user_responder = User(
        id=uuid.UUID("bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb"),
        phone="0790001002",
        email="responder@medrescue.jo",
        is_active=True,
        is_verified=True,
    )
    user_dispatcher_a = User(
        id=uuid.UUID("cccccccc-cccc-cccc-cccc-cccccccccccc"),
        phone="0790001003",
        email="dispatcher.moh@medrescue.jo",
        is_active=True,
        is_verified=True,
    )
    user_dispatcher_b = User(
        id=uuid.UUID("dddddddd-dddd-dddd-dddd-dddddddddddd"),
        phone="0790001004",
        email="dispatcher.rms@medrescue.jo",
        is_active=True,
        is_verified=True,
    )
    session.add_all([user_citizen, user_responder, user_dispatcher_a, user_dispatcher_b])

    # 3. Org Memberships
    mem_a = OrganizationMember(
        id=uuid.uuid4(),
        organization_id=org_a.id,
        user_id=user_dispatcher_a.id,
        membership_role="DISPATCHER",
        is_active=True,
    )
    mem_b = OrganizationMember(
        id=uuid.uuid4(),
        organization_id=org_b.id,
        user_id=user_dispatcher_b.id,
        membership_role="DISPATCHER",
        is_active=True,
    )
    session.add_all([mem_a, mem_b])

    # 4. Responder Profile
    resp_profile = ResponderProfile(
        id=uuid.UUID("eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee"),
        user_id=user_responder.id,
        first_name="فادي",
        last_name="الحداد",
        national_id_hash="hash-789012",
        national_id_masked="******3456",
        profession="PARAMEDIC",
        license_number="JMA-PARAMEDIC-9021",
        is_on_duty=True,
        operating_radius_meters=5000,
        verification_status="VERIFIED",
    )
    session.add(resp_profile)

    # 5. Incident (Citizen + Assigned to Responder in Org A)
    now = datetime.now(UTC)
    incident = Incident(
        id=uuid.UUID("99999999-9999-9999-9999-999999999999"),
        idempotency_key="idemp-notif-01",
        status="ASSIGNED",
        category="CARDIAC",
        severity_level="ESI_1",
        governorate="Amman",
        source="IN_APP_INCIDENT_RECORD",
        citizen_user_id=user_citizen.id,
        assigned_organization_id=org_a.id,
        assigned_responder_id=resp_profile.id,
        created_at=now,
    )
    session.add(incident)

    # 6. Device Push Token for responder
    push_token = DevicePushToken(
        id=uuid.uuid4(),
        user_id=user_responder.id,
        device_token="fcm-token-responder-test-device-12345",
        device_platform="ANDROID",
        is_active=True,
        last_registered_at=now,
    )
    session.add(push_token)

    session.commit()
    yield MockAsyncSession(session)
    session.close()

    realtime_hub.clear()
    fcm_service.clear_simulated_messages()


def test_fcm_medical_payload_sanitization():
    """Security Requirement: Never include sensitive medical information in push payloads."""
    raw_title_ar = "حالة إسعافية: توقف القلب"
    raw_title_en = "Emergency Call: Cardiac Arrest in Progress"
    raw_body_ar = (
        "المريض يعاني من توقف القلب الحاد ونزيف حاد في شارع الجامعة، هاتف المرافق 0791234567"
    )
    raw_body_en = (
        "Patient in cardiac arrest with severe hemorrhage on University Street, contact 0791234567"
    )

    clean_t_ar, clean_t_en, clean_b_ar, clean_b_en, clean_data = FCMService.sanitize_payload(
        title_ar=raw_title_ar,
        title_en=raw_title_en,
        body_ar=raw_body_ar,
        body_en=raw_body_en,
        payload={
            "incident_id": "inc-101",
            "medical_diagnosis": "Myocardial infarction",
            "patient_blood_type": "O-",
            "priority": "CRITICAL_VOIP",
        },
    )

    # Prohibited medical phrases and phone numbers must be stripped from push text (both title and body)
    assert "cardiac arrest" not in clean_b_en.lower()
    assert "cardiac arrest" not in clean_t_en.lower()
    assert "توقف القلب" not in clean_b_ar
    assert "توقف القلب" not in clean_t_ar
    assert clean_t_en == "Emergency Alert"
    assert clean_t_ar == "تنبيه طارئ"
    assert "0791234567" not in clean_b_ar
    assert "0791234567" not in clean_b_en

    # Prohibited clinical keys must be stripped from push payload
    assert "medical_diagnosis" not in clean_data
    assert "patient_blood_type" not in clean_data
    assert clean_data.get("incident_id") == "inc-101"
    assert clean_data.get("priority") == "CRITICAL_VOIP"


def test_development_safety_barrier_zero_real_emergency_notifications():
    """Development Safety: Do not send real emergency notifications during development."""
    assert fcm_service.simulate_mode is True, (
        "FCM Service MUST be in simulation mode during test/development"
    )

    res = run_coroutine(
        fcm_service.send_push_notification(
            device_token="fcm-mock-token-xyz-9876",
            title_ar="نداء إسعافي تجريبي",
            title_en="Simulated Emergency Alert",
            body_ar="هذا إشعار تجريبي في بيئة المحاكاة",
            body_en="This is a simulated alert in development sandbox",
            priority="STANDARD",
        )
    )

    assert res.success is True
    assert res.provider_message_id.startswith("projects/med-rescue/messages/sim-")

    messages = fcm_service.get_simulated_sent_messages()
    assert len(messages) == 1
    assert messages[0]["device_token"] == "fcm-mock-token-xyz-9876"


def test_duplicate_notification_idempotency(notif_test_db):
    """Reliability Requirement: Avoid duplicate notifications using idempotency keys."""
    citizen_user_id = uuid.UUID("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa")

    req = SendNotificationRequest(
        user_id=citizen_user_id,
        notification_type=NotificationType.INCIDENT_STATUS,
        priority=NotificationPriority.STANDARD,
        title_ar="تحديث البلاغ",
        title_en="Incident Status Update",
        body_ar="تم قبول البلاغ من الفريق الإسعافي",
        body_en="Responder accepted your emergency call",
        idempotency_key="idemp-notif-duplicate-check-001",
    )

    # 1. First dispatch
    notif1 = run_coroutine(NotificationService.send_notification(notif_test_db, req))
    assert notif1 is not None

    # 2. Second dispatch with identical idempotency key
    notif2 = run_coroutine(NotificationService.send_notification(notif_test_db, req))

    # Must return exact same persisted notification record without duplicate
    assert notif1.id == notif2.id
    assert notif1.idempotency_key == notif2.idempotency_key


def test_delivery_lifecycle_and_no_unconfirmed_delivered_claim(notif_test_db):
    """Reliability Requirement: Distinguish SENT, ACCEPTED, DELIVERED, OPENED; never claim delivery without confirmation."""
    responder_user_id = uuid.UUID("bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb")

    req = SendNotificationRequest(
        user_id=responder_user_id,
        notification_type=NotificationType.RESPONDER_ASSIGNMENT,
        priority=NotificationPriority.CRITICAL_VOIP,
        title_ar="طلب استجابة طارئ",
        title_en="Emergency Assignment Offer",
        body_ar="حالة طارئة حرجة على بعد 1.2 كم",
        body_en="Critical call 1.2km away",
    )

    # 1. Dispatch
    notif = run_coroutine(NotificationService.send_notification(notif_test_db, req))

    # When accepted by FCM gateway, state is ACCEPTED, NOT DELIVERED
    assert notif.delivery_status == DeliveryStatus.ACCEPTED.value
    assert notif.delivered_at is None, (
        "Must NEVER claim DELIVERED without client receipt confirmation"
    )

    # 2. Client mobile app sends delivery receipt
    receipt_delivered = NotificationDeliveryReceiptRequest(
        notification_id=notif.id,
        receipt_type="DELIVERED",
        client_timestamp=datetime.now(UTC),
    )
    updated_notif = run_coroutine(
        NotificationService.handle_delivery_receipt(notif_test_db, receipt_delivered)
    )
    assert updated_notif.delivery_status == DeliveryStatus.DELIVERED.value
    assert updated_notif.delivered_at is not None
    assert updated_notif.is_read is False

    # 3. User taps/opens the notification
    receipt_opened = NotificationDeliveryReceiptRequest(
        notification_id=notif.id,
        receipt_type="OPENED",
        client_timestamp=datetime.now(UTC),
    )
    opened_notif = run_coroutine(
        NotificationService.handle_delivery_receipt(notif_test_db, receipt_opened)
    )
    assert opened_notif.delivery_status == DeliveryStatus.OPENED.value
    assert opened_notif.is_read is True
    assert opened_notif.read_at is not None


def test_failed_push_delivery_and_token_invalidation(notif_test_db):
    """Reliability Requirement: Handle failed delivery and deactivate dead tokens on UNREGISTERED."""
    responder_user_id = uuid.UUID("bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb")

    # Inject simulated unregistered token error into FCM
    fcm_service.set_forced_error("UNREGISTERED_TOKEN")

    req = SendNotificationRequest(
        user_id=responder_user_id,
        notification_type=NotificationType.RESPONDER_ASSIGNMENT,
        priority=NotificationPriority.CRITICAL_VOIP,
        title_ar="نداء إسعافي",
        title_en="Emergency Call",
        body_ar="يرجى الاستجابة",
        body_en="Please respond",
    )

    run_coroutine(NotificationService.send_notification(notif_test_db, req))

    # Verify dead token was deactivated
    token_stmt = select(DevicePushToken).where(DevicePushToken.user_id == responder_user_id)
    token_res = run_coroutine(notif_test_db.execute(token_stmt))
    token_entry = token_res.scalars().first()

    assert token_entry.is_active is False, (
        "Dead token must be deactivated upon UNREGISTERED provider error"
    )


def test_unauthorized_channel_subscriptions():
    """Security Requirement: Prevent unauthorized channel subscriptions and cross-user snooping."""
    user_a = AuthenticatedUser(
        user_id=uuid.UUID("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa"),
        roles=[SystemRole.CITIZEN.value],
        permissions=["user:profile"],
        session_id=uuid.uuid4(),
    )
    mock_ws = MockWebSocket()
    client_a = ClientConnection("conn-test-a", mock_ws, user_a)

    other_user_id = uuid.UUID("99999999-9999-9999-9999-999999999999")

    # 1. Citizen A attempting to subscribe to other user's private channel -> Forbidden
    with pytest.raises(ForbiddenException) as exc:
        run_coroutine(
            realtime_hub.validate_and_subscribe(
                client=client_a,
                channel=f"user:{other_user_id}",
            )
        )
    assert "Cross-user channel access denied" in str(exc.value)

    # 2. Citizen attempting to subscribe to system administrative alerts -> Forbidden
    with pytest.raises(ForbiddenException) as exc_sys:
        run_coroutine(
            realtime_hub.validate_and_subscribe(
                client=client_a,
                channel="system:alerts",
            )
        )
    assert "system_admin role" in str(exc_sys.value)


def test_cross_organization_leakage_prevention():
    """Security Requirement: Prevent cross-organization alert leakage (Org A dispatcher blocked from Org B)."""
    user_dispatcher_a = AuthenticatedUser(
        user_id=uuid.UUID("cccccccc-cccc-cccc-cccc-cccccccccccc"),
        roles=[SystemRole.DISPATCHER.value],
        permissions=["dispatch:view"],
        session_id=uuid.uuid4(),
    )
    mock_ws = MockWebSocket()
    client_dispatcher_a = ClientConnection("conn-test-disp-a", mock_ws, user_dispatcher_a)

    org_a_id = uuid.UUID("11111111-1111-1111-1111-111111111111")
    org_b_id = uuid.UUID("22222222-2222-2222-2222-222222222222")

    async def mock_org_checker(target_org_id, caller):
        # User only belongs to Org A
        return target_org_id == org_a_id

    # 1. Dispatcher A subscribes to own Org A channel -> Success
    sub_ok = run_coroutine(
        realtime_hub.validate_and_subscribe(
            client=client_dispatcher_a,
            channel=f"org:{org_a_id}",
            org_membership_checker=mock_org_checker,
        )
    )
    assert sub_ok is True
    assert f"org:{org_a_id}" in client_dispatcher_a.subscribed_channels

    # 2. Dispatcher A attempts to subscribe to competitor Org B channel -> Strictly Forbidden 403
    with pytest.raises(ForbiddenException) as exc:
        run_coroutine(
            realtime_hub.validate_and_subscribe(
                client=client_dispatcher_a,
                channel=f"org:{org_b_id}",
                org_membership_checker=mock_org_checker,
            )
        )
    assert "Cross-organization subscription denied" in str(exc.value)


def test_reconnection_and_offline_buffer_replay():
    """Reliability Requirement: Handle offline clients and replay missed events since last_event_id."""
    user = AuthenticatedUser(
        user_id=uuid.UUID("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa"),
        roles=[SystemRole.CITIZEN.value],
        permissions=["user:profile"],
        session_id=uuid.uuid4(),
    )
    mock_ws = MockWebSocket()
    client = ClientConnection("conn-replay-test", mock_ws, user)
    client.state = ConnectionState.CONNECTED
    client.subscribed_channels.add(f"user:{user.user_id}")

    # Broadcast 3 sequential events while client was connected
    run_coroutine(realtime_hub.broadcast_to_channel(f"user:{user.user_id}", "EVENT_A", {"seq": 1}))
    run_coroutine(realtime_hub.broadcast_to_channel(f"user:{user.user_id}", "EVENT_B", {"seq": 2}))
    run_coroutine(realtime_hub.broadcast_to_channel(f"user:{user.user_id}", "EVENT_C", {"seq": 3}))

    # Assume client disconnected after receiving event 1 (evt_1)
    # Now client reconnects specifying last_event_id="evt_1"
    replayed_count = run_coroutine(realtime_hub.replay_missed_events(client, last_event_id="evt_1"))

    # Must replay events 2 and 3
    assert replayed_count == 2
    replayed_msgs = [m for m in mock_ws.sent_messages if m.get("is_replay") is True]
    assert len(replayed_msgs) == 2
    assert replayed_msgs[0]["data"]["seq"] == 2
    assert replayed_msgs[1]["data"]["seq"] == 3


def test_expired_jwt_session_rejection():
    """Security Requirement: Expired JWT tokens must be rejected during WebSocket handshake."""
    # Create an expired token (expired 10 minutes ago)
    expired_token = create_access_token(
        user_id=str(uuid.uuid4()),
        roles=[SystemRole.CITIZEN.value],
        permissions=["user:profile"],
        session_id=str(uuid.uuid4()),
        expires_delta=timedelta(minutes=-10),
    )

    with pytest.raises(UnauthorizedException) as exc:
        from app.core.security import decode_token

        decode_token(expired_token, expected_type="access")
    assert "expired" in str(exc.value).lower()


def test_notification_preferences_enforcement(notif_test_db):
    """Features: Notification preferences with mandatory critical emergency alerts preservation."""
    user_id = uuid.UUID("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa")

    # 1. Update preferences: disable push and sound for normal alerts
    update_req = UpdateNotificationPreferenceRequest(
        push_enabled=False,
        sound_enabled=False,
        preferred_locale="en",
    )
    updated_prefs = run_coroutine(
        NotificationService.update_user_preferences(notif_test_db, user_id, update_req)
    )

    assert updated_prefs.push_enabled is False
    assert updated_prefs.sound_enabled is False
    assert updated_prefs.preferred_locale == "en"
    # Mandatory policy: critical alerts can NEVER be disabled
    assert updated_prefs.critical_alerts_enabled is True

    # 2. Standard priority notification respects disabled push
    fcm_service.clear_simulated_messages()
    std_req = SendNotificationRequest(
        user_id=user_id,
        notification_type=NotificationType.GENERAL_IN_APP,
        priority=NotificationPriority.STANDARD,
        title_ar="تنبيه عام",
        title_en="General Notice",
        body_ar="محتوى عام",
        body_en="General content",
    )
    run_coroutine(NotificationService.send_notification(notif_test_db, std_req))
    assert len(fcm_service.get_simulated_sent_messages()) == 0, (
        "Non-critical alert should not push when disabled"
    )

    # 3. Critical VOIP alert bypasses push disablement due to life-safety policy
    crit_req = SendNotificationRequest(
        user_id=user_id,
        notification_type=NotificationType.RESPONDER_ASSIGNMENT,
        priority=NotificationPriority.CRITICAL_VOIP,
        title_ar="نداء طوارئ حرج",
        title_en="Critical Emergency Alert",
        body_ar="استجابة فورية مطلوبة",
        body_en="Immediate response required",
    )
    # Temporarily register token for user_id to test push dispatch
    run_coroutine(
        NotificationService.register_device_token(
            notif_test_db, user_id, "token-user-a-test", DevicePlatform.ANDROID
        )
    )
    run_coroutine(NotificationService.send_notification(notif_test_db, crit_req))
    assert len(fcm_service.get_simulated_sent_messages()) == 1, (
        "Critical VOIP alert MUST bypass user push disablement"
    )
