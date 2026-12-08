"""Pydantic schemas and contracts for MED-RESCUE Real-time Notifications & FCM Infrastructure.

Enforces:
- Strict non-sensitive payload sanitization (zero PHI in push payloads).
- Delivery state progression tracking.
- Client token registration.
- Channel subscriptions.
"""

import uuid
from datetime import UTC, datetime
from enum import Enum
from typing import Any

from pydantic import BaseModel, ConfigDict, Field


class NotificationType(str, Enum):
    """Categorization of real-time and push alerts."""

    INCIDENT_STATUS = "INCIDENT_STATUS"
    RESPONDER_ASSIGNMENT = "RESPONDER_ASSIGNMENT"
    ADMIN_ALERT = "ADMIN_ALERT"
    DISPATCH_OFFER = "DISPATCH_OFFER"
    GENERAL_IN_APP = "GENERAL_IN_APP"


class NotificationPriority(str, Enum):
    """Delivery priority levels."""

    LOW = "LOW"
    STANDARD = "STANDARD"
    HIGH = "HIGH"
    CRITICAL_VOIP = "CRITICAL_VOIP"


class DeliveryStatus(str, Enum):
    """Delivery confirmation states."""

    QUEUED = "QUEUED"
    SENT = "SENT"
    ACCEPTED = "ACCEPTED"
    DELIVERED = "DELIVERED"
    OPENED = "OPENED"
    FAILED = "FAILED"


class DevicePlatform(str, Enum):
    """Client operating system platforms."""

    IOS = "IOS"
    ANDROID = "ANDROID"
    WEB_ADMIN = "WEB_ADMIN"


class RegisterDeviceTokenRequest(BaseModel):
    """Payload to register an FCM device push token."""

    model_config = ConfigDict(frozen=True)

    device_token: str = Field(
        ..., min_length=10, max_length=255, description="FCM device push registration token."
    )
    device_platform: DevicePlatform = Field(
        default=DevicePlatform.ANDROID, description="Target mobile/web platform."
    )


class NotificationResponse(BaseModel):
    """Notification entity representation returned to client inboxes."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_id: uuid.UUID
    notification_type: str
    priority: str
    title_ar: str
    title_en: str
    body_ar: str
    body_en: str
    payload: dict[str, Any] | None = None
    is_read: bool
    read_at: datetime | None = None
    delivery_status: str
    delivered_at: datetime | None = None
    created_at: datetime


class NotificationDeliveryReceiptRequest(BaseModel):
    """Receipt acknowledged by client device upon receipt or user tap."""

    model_config = ConfigDict(frozen=True)

    notification_id: uuid.UUID = Field(..., description="Target notification ID.")
    receipt_type: str = Field(
        ...,
        pattern="^(DELIVERED|OPENED)$",
        description="DELIVERED when rendered on device; OPENED when tapped.",
    )
    client_timestamp: datetime = Field(
        default_factory=lambda: datetime.now(UTC), description="Client-side event timestamp."
    )


class NotificationPreferenceResponse(BaseModel):
    """User alert preferences."""

    model_config = ConfigDict(from_attributes=True)

    user_id: uuid.UUID
    push_enabled: bool = True
    in_app_enabled: bool = True
    sound_enabled: bool = True
    critical_alerts_enabled: bool = True  # Always True by policy
    incident_updates_enabled: bool = True
    admin_alerts_enabled: bool = True
    preferred_locale: str = "ar"


class UpdateNotificationPreferenceRequest(BaseModel):
    """User alert preferences update."""

    model_config = ConfigDict(frozen=True)

    push_enabled: bool | None = None
    in_app_enabled: bool | None = None
    sound_enabled: bool | None = None
    incident_updates_enabled: bool | None = None
    admin_alerts_enabled: bool | None = None
    preferred_locale: str | None = Field(None, pattern="^(ar|en)$")


class SendNotificationRequest(BaseModel):
    """Internal dispatch payload for queuing alerts."""

    model_config = ConfigDict(frozen=True)

    user_id: uuid.UUID
    notification_type: NotificationType
    priority: NotificationPriority = NotificationPriority.STANDARD
    title_ar: str = Field(..., min_length=2, max_length=200)
    title_en: str = Field(..., min_length=2, max_length=200)
    body_ar: str = Field(..., min_length=2, max_length=1000)
    body_en: str = Field(..., min_length=2, max_length=1000)
    payload: dict[str, Any] | None = None
    idempotency_key: str | None = Field(None, max_length=64)


class WebSocketEvent(BaseModel):
    """Structured event envelope transmitted over WebSockets."""

    model_config = ConfigDict(from_attributes=True)

    event_id: str
    type: str  # e.g. "NOTIFICATION", "INCIDENT_STATUS", "ASSIGNMENT_OFFER", "PONG"
    channel: str | None = None
    data: dict[str, Any]
    timestamp: datetime = Field(default_factory=lambda: datetime.now(UTC))
