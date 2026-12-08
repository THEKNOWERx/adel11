"""Real-time Notification and WebSocket Endpoints for MED-RESCUE Jordan."""

import json
import logging
import uuid
from datetime import UTC, datetime
from typing import Any

from fastapi import (
    APIRouter,
    Depends,
    Header,
    Query,
    WebSocket,
    WebSocketDisconnect,
    status,
)
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import ForbiddenException
from app.core.security import decode_token
from app.db.session import get_db_session
from app.models.emergency import Incident
from app.models.identity import OrganizationMember, ResponderProfile
from app.permissions.rbac import (
    AuthenticatedUser,
    SystemRole,
    get_current_user_claims,
    require_role,
)
from app.schemas.common import create_success_response
from app.schemas.notifications import (
    NotificationDeliveryReceiptRequest,
    NotificationPreferenceResponse,
    NotificationResponse,
    RegisterDeviceTokenRequest,
    SendNotificationRequest,
    UpdateNotificationPreferenceRequest,
)
from app.services.notification_service import NotificationService
from app.services.realtime_hub import realtime_hub

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/notifications", tags=["Real-time Notifications & FCM"])


# 1. Device Token Management
@router.post(
    "/devices",
    response_model=dict,
    summary="Register or refresh an FCM device push token",
)
async def register_device_token(
    request: RegisterDeviceTokenRequest,
    current_user: AuthenticatedUser = Depends(get_current_user_claims),
    db: AsyncSession = Depends(get_db_session),
    x_correlation_id: str | None = Header(None, alias="X-Correlation-ID"),
) -> dict[str, Any]:
    """Registers FCM push token for mobile/web device."""
    correlation_id = x_correlation_id or f"dev-{uuid.uuid4().hex[:8]}"
    token_entry = await NotificationService.register_device_token(
        db=db,
        user_id=current_user.user_id,
        device_token=request.device_token,
        platform=request.device_platform,
    )
    return create_success_response(
        data={
            "device_token_id": str(token_entry.id),
            "registered_at": token_entry.last_registered_at.isoformat(),
        },
        correlation_id=correlation_id,
    )


@router.delete(
    "/devices/{device_token}",
    response_model=dict,
    summary="Deactivate an FCM device push token upon logout",
)
async def unregister_device_token(
    device_token: str,
    current_user: AuthenticatedUser = Depends(get_current_user_claims),
    db: AsyncSession = Depends(get_db_session),
    x_correlation_id: str | None = Header(None, alias="X-Correlation-ID"),
) -> dict[str, Any]:
    """Deactivates push token to prevent notification delivery to logged-out devices."""
    correlation_id = x_correlation_id or f"undev-{uuid.uuid4().hex[:8]}"
    success = await NotificationService.unregister_device_token(db=db, device_token=device_token)
    return create_success_response(data={"deactivated": success}, correlation_id=correlation_id)


# 2. In-App Notifications Inbox
@router.get(
    "",
    response_model=dict,
    summary="Retrieve in-app notifications inbox for authenticated caller",
)
async def list_notifications(
    limit: int = Query(50, ge=1, le=100),
    unread_only: bool = Query(False),
    current_user: AuthenticatedUser = Depends(get_current_user_claims),
    db: AsyncSession = Depends(get_db_session),
    x_correlation_id: str | None = Header(None, alias="X-Correlation-ID"),
) -> dict[str, Any]:
    """Returns in-app notifications ordered by timestamp descending."""
    correlation_id = x_correlation_id or f"notif-{uuid.uuid4().hex[:8]}"
    notifications = await NotificationService.get_user_notifications(
        db=db,
        user_id=current_user.user_id,
        limit=limit,
        unread_only=unread_only,
    )
    data = [NotificationResponse.model_validate(n).model_dump(mode="json") for n in notifications]
    return create_success_response(data=data, correlation_id=correlation_id)


@router.get(
    "/unread-count",
    response_model=dict,
    summary="Get unread notification count badge",
)
async def get_unread_count(
    current_user: AuthenticatedUser = Depends(get_current_user_claims),
    db: AsyncSession = Depends(get_db_session),
    x_correlation_id: str | None = Header(None, alias="X-Correlation-ID"),
) -> dict[str, Any]:
    """Returns integer count of unread in-app alerts."""
    correlation_id = x_correlation_id or f"unr-{uuid.uuid4().hex[:8]}"
    count = await NotificationService.get_unread_count(db=db, user_id=current_user.user_id)
    return create_success_response(data={"unread_count": count}, correlation_id=correlation_id)


@router.patch(
    "/{notification_id}/read",
    response_model=dict,
    summary="Mark an in-app notification as read",
)
async def mark_notification_read(
    notification_id: uuid.UUID,
    current_user: AuthenticatedUser = Depends(get_current_user_claims),
    db: AsyncSession = Depends(get_db_session),
    x_correlation_id: str | None = Header(None, alias="X-Correlation-ID"),
) -> dict[str, Any]:
    """Marks an alert read and transitions delivery status to OPENED."""
    correlation_id = x_correlation_id or f"read-{uuid.uuid4().hex[:8]}"
    notification = await NotificationService.mark_as_read(
        db=db,
        notification_id=notification_id,
        user_id=current_user.user_id,
    )
    return create_success_response(
        data=NotificationResponse.model_validate(notification).model_dump(mode="json"),
        correlation_id=correlation_id,
    )


@router.patch(
    "/read-all",
    response_model=dict,
    summary="Mark all in-app notifications as read",
)
async def mark_all_read(
    current_user: AuthenticatedUser = Depends(get_current_user_claims),
    db: AsyncSession = Depends(get_db_session),
    x_correlation_id: str | None = Header(None, alias="X-Correlation-ID"),
) -> dict[str, Any]:
    """Marks all user alerts read in a single atomic transaction."""
    correlation_id = x_correlation_id or f"readall-{uuid.uuid4().hex[:8]}"
    count = await NotificationService.mark_all_as_read(db=db, user_id=current_user.user_id)
    return create_success_response(data={"marked_read_count": count}, correlation_id=correlation_id)


# 3. Delivery Tracking Receipt Endpoint
@router.post(
    "/receipt",
    response_model=dict,
    summary="Submit client-side delivery receipt or open confirmation",
)
async def submit_delivery_receipt(
    receipt: NotificationDeliveryReceiptRequest,
    current_user: AuthenticatedUser = Depends(get_current_user_claims),
    db: AsyncSession = Depends(get_db_session),
    x_correlation_id: str | None = Header(None, alias="X-Correlation-ID"),
) -> dict[str, Any]:
    """Updates delivery lifecycle state to DELIVERED or OPENED with client timestamp."""
    correlation_id = x_correlation_id or f"rcpt-{uuid.uuid4().hex[:8]}"
    notification = await NotificationService.handle_delivery_receipt(db=db, receipt=receipt)
    return create_success_response(
        data={
            "notification_id": str(notification.id),
            "delivery_status": notification.delivery_status,
            "delivered_at": notification.delivered_at.isoformat()
            if notification.delivered_at
            else None,
        },
        correlation_id=correlation_id,
    )


# 4. User Notification Preferences
@router.get(
    "/preferences",
    response_model=dict,
    summary="Retrieve user alert preferences",
)
async def get_notification_preferences(
    current_user: AuthenticatedUser = Depends(get_current_user_claims),
    db: AsyncSession = Depends(get_db_session),
    x_correlation_id: str | None = Header(None, alias="X-Correlation-ID"),
) -> dict[str, Any]:
    """Returns current notification channel and sound preferences."""
    correlation_id = x_correlation_id or f"pref-{uuid.uuid4().hex[:8]}"
    prefs = await NotificationService.get_or_create_user_preferences(
        db=db, user_id=current_user.user_id
    )
    return create_success_response(
        data=NotificationPreferenceResponse.model_validate(prefs).model_dump(mode="json"),
        correlation_id=correlation_id,
    )


@router.put(
    "/preferences",
    response_model=dict,
    summary="Update user alert preferences",
)
async def update_notification_preferences(
    request: UpdateNotificationPreferenceRequest,
    current_user: AuthenticatedUser = Depends(get_current_user_claims),
    db: AsyncSession = Depends(get_db_session),
    x_correlation_id: str | None = Header(None, alias="X-Correlation-ID"),
) -> dict[str, Any]:
    """Updates preferences while enforcing mandatory critical alerts enabled."""
    correlation_id = x_correlation_id or f"upref-{uuid.uuid4().hex[:8]}"
    prefs = await NotificationService.update_user_preferences(
        db=db,
        user_id=current_user.user_id,
        updates=request,
    )
    return create_success_response(
        data=NotificationPreferenceResponse.model_validate(prefs).model_dump(mode="json"),
        correlation_id=correlation_id,
    )


# 5. Internal / Administrative Dispatch Trigger
@router.post(
    "/dispatch",
    response_model=dict,
    summary="Dispatch notification (Authorized for dispatchers and administrators)",
)
async def dispatch_notification(
    request: SendNotificationRequest,
    current_user: AuthenticatedUser = Depends(
        require_role(
            SystemRole.SYSTEM_ADMIN,
            SystemRole.DISPATCHER,
            SystemRole.MEDICAL_SUPERVISOR,
        )
    ),
    db: AsyncSession = Depends(get_db_session),
    x_correlation_id: str | None = Header(None, alias="X-Correlation-ID"),
) -> dict[str, Any]:
    """Dispatches sanitized notification across WebSockets and push channels."""
    correlation_id = x_correlation_id or f"disp-{uuid.uuid4().hex[:8]}"
    notification = await NotificationService.send_notification(db=db, request=request)
    return create_success_response(
        data=NotificationResponse.model_validate(notification).model_dump(mode="json"),
        correlation_id=correlation_id,
    )


# 6. Secured WebSocket Real-time Endpoint
@router.websocket("/ws")
async def websocket_realtime_endpoint(
    websocket: WebSocket,
    token: str | None = Query(None),
    reconnect_last_event_id: str | None = Query(None),
    client_platform: str = Query("ANDROID"),
    db: AsyncSession = Depends(get_db_session),
) -> None:
    """Secured real-time WebSocket connection for in-app events and multi-tenant channel subscriptions."""
    # 1. Authenticate WebSocket handshake via JWT
    if not token:
        await websocket.close(
            code=status.WS_1008_POLICY_VIOLATION, reason="Missing authentication token"
        )
        return

    try:
        claims = decode_token(token, expected_type="access")
        user = AuthenticatedUser(
            user_id=uuid.UUID(claims["sub"]),
            roles=claims.get("roles", []),
            permissions=claims.get("permissions", []),
            session_id=uuid.UUID(claims["session_id"]),
        )
    except Exception as e:
        logger.warning(f"WebSocket handshake failed authentication: {e}")
        await websocket.close(
            code=status.WS_1008_POLICY_VIOLATION, reason="Invalid or expired token"
        )
        return

    await websocket.accept()

    # 2. Register with Real-time Hub
    client = await realtime_hub.register_connection(
        websocket=websocket,
        user=user,
        client_platform=client_platform,
        reconnect_last_event_id=reconnect_last_event_id,
    )

    # Helper checkers for channel authorization
    async def check_incident_participant(inc_id: uuid.UUID, caller: AuthenticatedUser) -> bool:
        stmt = select(Incident).where(Incident.id == inc_id)
        res = await db.execute(stmt)
        inc = res.scalars().first()
        if not inc:
            return False
        if inc.citizen_user_id == caller.user_id:
            return True
        if caller.is_system_admin:
            return True
        # Check responder profile
        resp_stmt = select(ResponderProfile.id).where(ResponderProfile.user_id == caller.user_id)
        resp_res = await db.execute(resp_stmt)
        resp_id = resp_res.scalars().first()
        if resp_id and inc.assigned_responder_id == resp_id:
            return True
        # Check organization dispatcher membership
        if inc.assigned_organization_id:
            mem_stmt = select(OrganizationMember.id).where(
                OrganizationMember.user_id == caller.user_id,
                OrganizationMember.organization_id == inc.assigned_organization_id,
                OrganizationMember.is_active == True,
            )
            mem_res = await db.execute(mem_stmt)
            if mem_res.scalars().first():
                return True
        return False

    async def check_org_membership(org_id: uuid.UUID, caller: AuthenticatedUser) -> bool:
        if caller.is_system_admin:
            return True
        mem_stmt = select(OrganizationMember.id).where(
            OrganizationMember.user_id == caller.user_id,
            OrganizationMember.organization_id == org_id,
            OrganizationMember.is_active == True,
        )
        mem_res = await db.execute(mem_stmt)
        return mem_res.scalars().first() is not None

    try:
        # Welcome message
        await client.send_event(
            {
                "type": "CONNECTION_ESTABLISHED",
                "connection_id": client.connection_id,
                "user_id": str(user.user_id),
                "timestamp": datetime.now(UTC).isoformat(),
            }
        )

        # 3. Connection Event Loop
        while True:
            text = await websocket.receive_text()
            try:
                msg = json.loads(text)
            except Exception:
                await client.send_event({"type": "ERROR", "message": "Invalid JSON frame."})
                continue

            action = msg.get("action", "").upper()

            # Heartbeat Ping/Pong
            if action == "PING":
                await client.send_event(
                    {"type": "PONG", "timestamp": datetime.now(UTC).isoformat()}
                )

            # Channel Subscription
            elif action == "SUBSCRIBE":
                channel = msg.get("channel", "")
                try:
                    await realtime_hub.validate_and_subscribe(
                        client=client,
                        channel=channel,
                        incident_participant_checker=check_incident_participant,
                        org_membership_checker=check_org_membership,
                    )
                except ForbiddenException as fe:
                    logger.warning(
                        f"Unauthorized channel subscription attempt by user {user.user_id}: {fe}"
                    )
                    await client.send_event(
                        {
                            "type": "SUBSCRIPTION_REJECTED",
                            "channel": channel,
                            "error": str(fe),
                        }
                    )

            # Delivery Receipt via WebSocket
            elif action == "RECEIPT":
                notif_id_str = msg.get("notification_id")
                receipt_type = msg.get("receipt_type", "DELIVERED")
                if notif_id_str:
                    try:
                        receipt_req = NotificationDeliveryReceiptRequest(
                            notification_id=uuid.UUID(notif_id_str),
                            receipt_type=receipt_type,
                            client_timestamp=datetime.now(UTC),
                        )
                        await NotificationService.handle_delivery_receipt(
                            db=db, receipt=receipt_req
                        )
                        await client.send_event(
                            {"type": "RECEIPT_ACK", "notification_id": notif_id_str}
                        )
                    except Exception as err:
                        logger.warning(f"Failed to process delivery receipt: {err}")

            # Reconnection Replay Request
            elif action == "RECONNECT":
                last_event_id = msg.get("last_event_id")
                if last_event_id:
                    replayed = await realtime_hub.replay_missed_events(client, last_event_id)
                    await client.send_event(
                        {"type": "RECONNECT_COMPLETE", "replayed_count": replayed}
                    )

            else:
                await client.send_event({"type": "UNKNOWN_ACTION", "action": action})

    except WebSocketDisconnect:
        logger.info(f"Client disconnected: {client.connection_id}")
    except Exception as exc:
        logger.warning(f"WebSocket session terminated with error: {exc}")
    finally:
        await realtime_hub.unregister_connection(client.connection_id)
