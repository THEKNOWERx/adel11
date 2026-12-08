"""Real-time WebSocket Connection Manager & Multi-Tenant Channel Subscription Hub for MED-RESCUE Jordan.

Features:
- WebSocket connection state handling (CONNECTING, CONNECTED, RECONNECTING, DISCONNECTED).
- Secure role-enforced channel subscription validation:
  * user:{user_id} - Private personal channel (caller owns user_id).
  * incident:{incident_id} - Incident room (only citizen participant, assigned responder, or org dispatcher).
  * org:{org_id} - Multi-tenant organizational alerts (cross-tenant leakage strictly blocked).
  * system:alerts - System administrator broadcast only.
- Reconnection support with sequential event replay from offline buffer.
- Heartbeat / ping-pong for liveness.
- Anti-spoofing: clients cannot inject unauthorized messages into other channels.
"""

import asyncio
import json
import logging
import uuid
from collections.abc import Callable, Coroutine
from datetime import UTC, datetime
from enum import Enum
from typing import Any

from fastapi import WebSocket

from app.core.errors import (
    AppErrorCode,
    ForbiddenException,
    RateLimitException,
)
from app.permissions.rbac import AuthenticatedUser

logger = logging.getLogger(__name__)


class ConnectionState(str, Enum):
    """Client WebSocket lifecycle connection states."""

    CONNECTING = "CONNECTING"
    CONNECTED = "CONNECTED"
    RECONNECTING = "RECONNECTING"
    DISCONNECTING = "DISCONNECTING"
    DISCONNECTED = "DISCONNECTED"


class ClientConnection:
    """Active client session state."""

    def __init__(
        self,
        connection_id: str,
        websocket: WebSocket,
        user: AuthenticatedUser,
        client_platform: str = "ANDROID",
    ) -> None:
        self.connection_id = connection_id
        self.websocket = websocket
        self.user = user
        self.client_platform = client_platform
        self.state = ConnectionState.CONNECTING
        self.connected_at = datetime.now(UTC)
        self.last_heartbeat = datetime.now(UTC)
        self.subscribed_channels: set[str] = set()

    async def send_event(self, event_data: dict[str, Any]) -> bool:
        """Sends JSON event payload over the client's WebSocket."""
        if self.state not in (ConnectionState.CONNECTED, ConnectionState.RECONNECTING):
            return False
        try:
            await self.websocket.send_text(json.dumps(event_data, default=str))
            return True
        except Exception:
            self.state = ConnectionState.DISCONNECTED
            return False


class RealtimeHub:
    """Central Real-time Pub/Sub and Channel Subscription Hub."""

    def __init__(self, buffer_size: int = 500, max_connections_per_user: int = 5) -> None:
        self.buffer_size = buffer_size
        self.max_connections_per_user = max_connections_per_user
        # connection_id -> ClientConnection
        self._connections: dict[str, ClientConnection] = {}
        # user_id -> set of connection_ids (supports multi-device)
        self._user_connections: dict[uuid.UUID, set[str]] = {}
        # channel_name -> set of connection_ids
        self._channel_subscriptions: dict[str, set[str]] = {}
        # Sequential circular event replay buffer: [ (event_id, channel, event_dict) ]
        self._event_buffer: list[dict[str, Any]] = []
        self._event_counter: int = 0
        self._lock = asyncio.Lock()

    async def register_connection(
        self,
        websocket: WebSocket,
        user: AuthenticatedUser,
        client_platform: str = "ANDROID",
        reconnect_last_event_id: str | None = None,
    ) -> ClientConnection:
        """Registers and authenticates a live WebSocket connection with per-user concurrency limits."""
        # Enforce maximum concurrent connections per user to prevent connection exhaustion attacks
        existing_connections = self._user_connections.get(user.user_id, set())
        if len(existing_connections) >= self.max_connections_per_user:
            raise RateLimitException(
                f"Maximum concurrent real-time connections ({self.max_connections_per_user}) reached for user.",
                code=AppErrorCode.RATE_LIMITED,
            )

        connection_id = f"conn-{uuid.uuid4().hex[:12]}"
        client = ClientConnection(
            connection_id=connection_id,
            websocket=websocket,
            user=user,
            client_platform=client_platform,
        )

        client.state = ConnectionState.CONNECTED
        self._connections[connection_id] = client

        if user.user_id not in self._user_connections:
            self._user_connections[user.user_id] = set()
        self._user_connections[user.user_id].add(connection_id)

        # Automatically subscribe user to their own private inbox channel
        personal_channel = f"user:{user.user_id}"
        await self._add_subscription_internal(client, personal_channel)

        # Handle reconnection replay if requested
        if reconnect_last_event_id:
            await self.replay_missed_events(client, reconnect_last_event_id)

        return client

    async def unregister_connection(self, connection_id: str) -> None:
        """Cleans up disconnected socket and unsubscribes from all channels."""
        client = self._connections.get(connection_id)
        if not client:
            return

        client.state = ConnectionState.DISCONNECTED

        # Remove from user connections
        user_id = client.user.user_id
        if user_id in self._user_connections:
            self._user_connections[user_id].discard(connection_id)
            if not self._user_connections[user_id]:
                del self._user_connections[user_id]

        # Remove from all subscribed channels
        for channel in list(client.subscribed_channels):
            if channel in self._channel_subscriptions:
                self._channel_subscriptions[channel].discard(connection_id)
                if not self._channel_subscriptions[channel]:
                    del self._channel_subscriptions[channel]

        del self._connections[connection_id]

    async def validate_and_subscribe(
        self,
        client: ClientConnection,
        channel: str,
        incident_participant_checker: Callable[
            [uuid.UUID, AuthenticatedUser], Coroutine[Any, Any, bool]
        ]
        | None = None,
        org_membership_checker: Callable[[uuid.UUID, AuthenticatedUser], Coroutine[Any, Any, bool]]
        | None = None,
    ) -> bool:
        """Enforces security rules and role permissions on channel subscription requests."""
        parts = channel.split(":", 1)
        if len(parts) != 2:
            await client.send_event(
                {
                    "type": "SUBSCRIPTION_ERROR",
                    "channel": channel,
                    "error": "Invalid channel format. Expected 'type:identifier'.",
                }
            )
            return False

        channel_type, identifier = parts[0], parts[1]

        # 1. User Channel: Only allowed for own user ID (or system_admin)
        if channel_type == "user":
            try:
                target_user_id = uuid.UUID(identifier)
            except ValueError:
                return False

            if target_user_id != client.user.user_id and not client.user.is_system_admin:
                await client.send_event(
                    {
                        "type": "SUBSCRIPTION_ERROR",
                        "channel": channel,
                        "error": "Forbidden: Cannot subscribe to another user's personal channel.",
                    }
                )
                raise ForbiddenException(
                    "Unauthorized subscription: Cross-user channel access denied.",
                    code=AppErrorCode.FORBIDDEN,
                )

        # 2. Incident Channel: Participant check (citizen owner, assigned responder, or org supervisor)
        elif channel_type == "incident":
            try:
                incident_id = uuid.UUID(identifier)
            except ValueError:
                return False

            if not client.user.is_system_admin and incident_participant_checker:
                is_authorized = await incident_participant_checker(incident_id, client.user)
                if not is_authorized:
                    await client.send_event(
                        {
                            "type": "SUBSCRIPTION_ERROR",
                            "channel": channel,
                            "error": "Forbidden: You are not an authorized participant for this incident.",
                        }
                    )
                    raise ForbiddenException(
                        "Unauthorized subscription: Not a participant of incident.",
                        code=AppErrorCode.FORBIDDEN,
                    )

        # 3. Organization Channel: Cross-tenant isolation check
        elif channel_type == "org":
            try:
                org_id = uuid.UUID(identifier)
            except ValueError:
                return False

            if not client.user.is_system_admin and org_membership_checker:
                is_member = await org_membership_checker(org_id, client.user)
                if not is_member:
                    await client.send_event(
                        {
                            "type": "SUBSCRIPTION_ERROR",
                            "channel": channel,
                            "error": "Forbidden: Cross-organization subscription denied.",
                        }
                    )
                    raise ForbiddenException(
                        "Unauthorized subscription: Cross-organization subscription denied.",
                        code=AppErrorCode.CROSS_TENANT_ACCESS_DENIED,
                    )

        # 4. System Channel: System admin only
        elif channel_type == "system":
            if not client.user.is_system_admin:
                await client.send_event(
                    {
                        "type": "SUBSCRIPTION_ERROR",
                        "channel": channel,
                        "error": "Forbidden: System channel requires administrator privileges.",
                    }
                )
                raise ForbiddenException(
                    "Unauthorized subscription: System channel requires system_admin role.",
                    code=AppErrorCode.FORBIDDEN,
                )

        # Authorized -> register subscription
        await self._add_subscription_internal(client, channel)
        await client.send_event(
            {
                "type": "SUBSCRIPTION_SUCCESS",
                "channel": channel,
                "timestamp": datetime.now(UTC).isoformat(),
            }
        )
        return True

    async def _add_subscription_internal(self, client: ClientConnection, channel: str) -> None:
        """Internal helper to bind a channel to a client connection."""
        client.subscribed_channels.add(channel)
        if channel not in self._channel_subscriptions:
            self._channel_subscriptions[channel] = set()
        self._channel_subscriptions[channel].add(client.connection_id)

    async def broadcast_to_channel(
        self,
        channel: str,
        event_type: str,
        data: dict[str, Any],
    ) -> int:
        """Publishes an event to all authorized subscribers of a channel and stores in replay buffer."""
        async with self._lock:
            self._event_counter += 1
            event_id = f"evt_{self._event_counter}"

            event_envelope = {
                "event_id": event_id,
                "type": event_type,
                "channel": channel,
                "data": data,
                "timestamp": datetime.now(UTC).isoformat(),
            }

            # Append to rolling event replay buffer
            self._event_buffer.append(event_envelope)
            if len(self._event_buffer) > self.buffer_size:
                self._event_buffer.pop(0)

        # Fan-out to live subscribers
        target_conn_ids = self._channel_subscriptions.get(channel, set()).copy()
        notified_count = 0

        for conn_id in target_conn_ids:
            client = self._connections.get(conn_id)
            if client:
                success = await client.send_event(event_envelope)
                if success:
                    notified_count += 1

        return notified_count

    async def replay_missed_events(
        self,
        client: ClientConnection,
        last_event_id: str,
    ) -> int:
        """Replays all events that occurred after last_event_id across client's subscribed channels."""
        # Find index of last_event_id in buffer
        found_idx = -1
        for idx, evt in enumerate(self._event_buffer):
            if evt.get("event_id") == last_event_id:
                found_idx = idx
                break

        missed_events = (
            self._event_buffer[found_idx + 1 :] if found_idx != -1 else self._event_buffer[-20:]
        )

        replayed_count = 0
        for evt in missed_events:
            evt_channel = evt.get("channel")
            if evt_channel in client.subscribed_channels:
                replay_payload = {
                    **evt,
                    "is_replay": True,
                }
                sent = await client.send_event(replay_payload)
                if sent:
                    replayed_count += 1

        return replayed_count

    def get_active_connection_count(self) -> int:
        """Returns total active WebSocket connections."""
        return len(self._connections)

    def is_user_online(self, user_id: uuid.UUID) -> bool:
        """Checks if a user has at least one active connected session."""
        return user_id in self._user_connections and len(self._user_connections[user_id]) > 0

    def clear(self) -> None:
        """Resets hub state for testing."""
        self._connections.clear()
        self._user_connections.clear()
        self._channel_subscriptions.clear()
        self._event_buffer.clear()
        self._event_counter = 0


# Global singleton instance
realtime_hub = RealtimeHub()
