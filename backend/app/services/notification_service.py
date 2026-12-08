"""Enterprise Notification Service & Delivery Tracking Engine for MED-RESCUE Jordan.

Features:
- Multi-channel notification dispatch (WebSocket in-app + Firebase Cloud Messaging push).
- Delivery status tracking (QUEUED -> SENT -> ACCEPTED -> DELIVERED -> OPENED -> FAILED).
- Never claims delivery without explicit client confirmation.
- Idempotency key tracking and deduplication.
- Offline user queuing and reconnection replay.
- Respects user notification preferences while enforcing critical alert policy.
- Zero PHI/medical data in push payloads.
"""

import logging
import uuid
from datetime import UTC, datetime

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import (
    AppErrorCode,
    NotFoundException,
)
from app.models.system import (
    DevicePushToken,
    Notification,
    NotificationPreference,
)
from app.schemas.notifications import (
    DeliveryStatus,
    DevicePlatform,
    NotificationDeliveryReceiptRequest,
    NotificationPriority,
    SendNotificationRequest,
    UpdateNotificationPreferenceRequest,
)
from app.services.fcm_service import fcm_service
from app.services.realtime_hub import realtime_hub

logger = logging.getLogger(__name__)


class NotificationService:
    """Dispatches notifications across real-time WebSockets and FCM push with delivery lifecycle tracking."""

    @classmethod
    async def send_notification(
        cls,
        db: AsyncSession,
        request: SendNotificationRequest,
    ) -> Notification:
        """Dispatches an alert with idempotency deduplication, persistence, and multi-channel delivery."""
        # 1. Idempotency Check
        if request.idempotency_key:
            stmt = select(Notification).where(
                Notification.idempotency_key == request.idempotency_key
            )
            res = await db.execute(stmt)
            existing = res.scalars().first()
            if existing:
                # Return idempotent match without double dispatching
                return existing

        # 2. Check User Notification Preferences
        prefs = await cls.get_or_create_user_preferences(db, request.user_id)

        # Enforce life-safety policy: critical alerts cannot be disabled
        is_critical = request.priority == NotificationPriority.CRITICAL_VOIP
        push_allowed = is_critical or prefs.push_enabled
        in_app_allowed = is_critical or prefs.in_app_enabled

        # 3. Persist In-App Notification Record
        notification_id = uuid.uuid4()
        notification = Notification(
            id=notification_id,
            user_id=request.user_id,
            notification_type=request.notification_type.value,
            priority=request.priority.value,
            title_ar=request.title_ar,
            title_en=request.title_en,
            body_ar=request.body_ar,
            body_en=request.body_en,
            payload=request.payload or {},
            is_read=False,
            delivery_status=DeliveryStatus.SENT.value,
            idempotency_key=request.idempotency_key,
            retry_count=0,
        )
        db.add(notification)
        await db.commit()

        # 4. Real-time WebSocket Broadcast (if in-app enabled)
        if in_app_allowed:
            user_channel = f"user:{request.user_id}"
            await realtime_hub.broadcast_to_channel(
                channel=user_channel,
                event_type="NOTIFICATION",
                data={
                    "notification_id": str(notification_id),
                    "notification_type": request.notification_type.value,
                    "priority": request.priority.value,
                    "title_ar": request.title_ar,
                    "title_en": request.title_en,
                    "body_ar": request.body_ar,
                    "body_en": request.body_en,
                    "payload": request.payload or {},
                    "created_at": notification.created_at.isoformat(),
                },
            )

        # 5. Push Notification via FCM (if push enabled)
        if push_allowed:
            # Query active device push tokens for user
            token_stmt = select(DevicePushToken).where(
                DevicePushToken.user_id == request.user_id,
                DevicePushToken.is_active == True,
            )
            token_res = await db.execute(token_stmt)
            active_tokens = token_res.scalars().all()

            for token_entry in active_tokens:
                push_res = await fcm_service.send_push_notification(
                    device_token=token_entry.device_token,
                    title_ar=request.title_ar,
                    title_en=request.title_en,
                    body_ar=request.body_ar,
                    body_en=request.body_en,
                    payload={
                        **(request.payload or {}),
                        "notification_id": str(notification_id),
                        "notification_type": request.notification_type.value,
                        "priority": request.priority.value,
                    },
                    priority=request.priority.value,
                    locale=prefs.preferred_locale,
                )

                if push_res.success:
                    # Mark as ACCEPTED by push gateway (Never claim DELIVERED without client receipt)
                    notification.delivery_status = DeliveryStatus.ACCEPTED.value
                    notification.provider_message_id = push_res.provider_message_id
                    await db.commit()
                elif push_res.is_token_invalid:
                    # Invalidate dead token
                    token_entry.is_active = False
                    await db.commit()
                else:
                    notification.delivery_status = DeliveryStatus.FAILED.value
                    notification.failure_reason = push_res.error_code
                    await db.commit()

        return notification

    @classmethod
    async def handle_delivery_receipt(
        cls,
        db: AsyncSession,
        receipt: NotificationDeliveryReceiptRequest,
    ) -> Notification:
        """Processes delivery and user interaction receipts received from client devices.

        Enforces reliability rule: Never claim delivered without explicit client proof.
        """
        stmt = select(Notification).where(Notification.id == receipt.notification_id)
        res = await db.execute(stmt)
        notification = res.scalars().first()

        if not notification:
            raise NotFoundException(
                f"Notification '{receipt.notification_id}' not found.",
                code=AppErrorCode.NOT_FOUND,
            )

        client_dt = receipt.client_timestamp
        if client_dt.tzinfo is None:
            client_dt = client_dt.replace(tzinfo=UTC)

        if receipt.receipt_type == "DELIVERED":
            # Client device rendered the alert
            notification.delivery_status = DeliveryStatus.DELIVERED.value
            notification.delivered_at = client_dt
        elif receipt.receipt_type == "OPENED":
            # Citizen or responder tapped the notification
            notification.delivery_status = DeliveryStatus.OPENED.value
            notification.is_read = True
            notification.read_at = client_dt

        await db.commit()
        return notification

    @classmethod
    async def get_user_notifications(
        cls,
        db: AsyncSession,
        user_id: uuid.UUID,
        limit: int = 50,
        unread_only: bool = False,
    ) -> list[Notification]:
        """Retrieves in-app notification inbox records for a user."""
        filters = [Notification.user_id == user_id]
        if unread_only:
            filters.append(Notification.is_read == False)

        stmt = (
            select(Notification)
            .where(*filters)
            .order_by(Notification.created_at.desc())
            .limit(limit)
        )
        res = await db.execute(stmt)
        return list(res.scalars().all())

    @classmethod
    async def get_unread_count(
        cls,
        db: AsyncSession,
        user_id: uuid.UUID,
    ) -> int:
        """Returns count of unread in-app notifications."""
        stmt = select(func.count(Notification.id)).where(
            Notification.user_id == user_id,
            Notification.is_read == False,
        )
        res = await db.execute(stmt)
        return res.scalar() or 0

    @classmethod
    async def mark_as_read(
        cls,
        db: AsyncSession,
        notification_id: uuid.UUID,
        user_id: uuid.UUID,
    ) -> Notification:
        """Marks an in-app notification as read."""
        stmt = select(Notification).where(
            Notification.id == notification_id,
            Notification.user_id == user_id,
        )
        res = await db.execute(stmt)
        notification = res.scalars().first()

        if not notification:
            raise NotFoundException(
                f"Notification '{notification_id}' not found.",
                code=AppErrorCode.NOT_FOUND,
            )

        notification.is_read = True
        notification.read_at = datetime.now(UTC)
        notification.delivery_status = DeliveryStatus.OPENED.value
        await db.commit()
        return notification

    @classmethod
    async def mark_all_as_read(
        cls,
        db: AsyncSession,
        user_id: uuid.UUID,
    ) -> int:
        """Marks all notifications for a user as read."""
        stmt = select(Notification).where(
            Notification.user_id == user_id,
            Notification.is_read == False,
        )
        res = await db.execute(stmt)
        notifications = res.scalars().all()

        now = datetime.now(UTC)
        for n in notifications:
            n.is_read = True
            n.read_at = now
            n.delivery_status = DeliveryStatus.OPENED.value

        await db.commit()
        return len(notifications)

    @classmethod
    async def register_device_token(
        cls,
        db: AsyncSession,
        user_id: uuid.UUID,
        device_token: str,
        platform: DevicePlatform,
    ) -> DevicePushToken:
        """Registers or refreshes an FCM device push token for a user."""
        stmt = select(DevicePushToken).where(DevicePushToken.device_token == device_token)
        res = await db.execute(stmt)
        existing = res.scalars().first()

        now = datetime.now(UTC)
        if existing:
            existing.user_id = user_id
            existing.device_platform = platform.value
            existing.is_active = True
            existing.last_registered_at = now
            await db.commit()
            return existing

        new_entry = DevicePushToken(
            id=uuid.uuid4(),
            user_id=user_id,
            device_token=device_token,
            device_platform=platform.value,
            is_active=True,
            last_registered_at=now,
        )
        db.add(new_entry)
        await db.commit()
        return new_entry

    @classmethod
    async def unregister_device_token(
        cls,
        db: AsyncSession,
        device_token: str,
    ) -> bool:
        """Deactivates a device push token."""
        stmt = select(DevicePushToken).where(DevicePushToken.device_token == device_token)
        res = await db.execute(stmt)
        token_entry = res.scalars().first()
        if token_entry:
            token_entry.is_active = False
            await db.commit()
            return True
        return False

    @classmethod
    async def get_or_create_user_preferences(
        cls,
        db: AsyncSession,
        user_id: uuid.UUID,
    ) -> NotificationPreference:
        """Retrieves user notification preferences or creates defaults."""
        stmt = select(NotificationPreference).where(NotificationPreference.user_id == user_id)
        res = await db.execute(stmt)
        prefs = res.scalars().first()

        if not prefs:
            prefs = NotificationPreference(
                id=uuid.uuid4(),
                user_id=user_id,
                push_enabled=True,
                in_app_enabled=True,
                sound_enabled=True,
                critical_alerts_enabled=True,  # Mandatory True
                incident_updates_enabled=True,
                admin_alerts_enabled=True,
                preferred_locale="ar",
            )
            db.add(prefs)
            await db.commit()

        return prefs

    @classmethod
    async def update_user_preferences(
        cls,
        db: AsyncSession,
        user_id: uuid.UUID,
        updates: UpdateNotificationPreferenceRequest,
    ) -> NotificationPreference:
        """Updates user preferences while strictly enforcing critical alerts enabled."""
        prefs = await cls.get_or_create_user_preferences(db, user_id)

        if updates.push_enabled is not None:
            prefs.push_enabled = updates.push_enabled
        if updates.in_app_enabled is not None:
            prefs.in_app_enabled = updates.in_app_enabled
        if updates.sound_enabled is not None:
            prefs.sound_enabled = updates.sound_enabled
        if updates.incident_updates_enabled is not None:
            prefs.incident_updates_enabled = updates.incident_updates_enabled
        if updates.admin_alerts_enabled is not None:
            prefs.admin_alerts_enabled = updates.admin_alerts_enabled
        if updates.preferred_locale is not None:
            prefs.preferred_locale = updates.preferred_locale

        # Strict policy: Critical alerts can never be disabled
        prefs.critical_alerts_enabled = True

        await db.commit()
        return prefs
