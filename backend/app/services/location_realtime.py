"""Real-time Responder Telemetry Hub & Authorized Dispatch Subscriptions.

Features:
1. Multi-tenant organization scoping for real-time dashboard subscriptions.
2. Reconnection support with instant last-known location replay.
3. Freshness enforcement: Zero false "LIVE" status on disconnected or stale units.
4. Broadcast on duty termination (units going off-duty).
"""

import uuid
from collections.abc import Callable, Coroutine
from datetime import UTC, datetime
from typing import Any

from app.core.errors import AppErrorCode, ForbiddenException
from app.permissions.rbac import AuthenticatedUser
from app.schemas.responder_location import LocationFreshness

LIVE_THRESHOLD_SECONDS = 60.0


class RealtimeLocationManager:
    """In-memory event hub for dispatcher live map subscriptions."""

    def __init__(self) -> None:
        # organization_id -> set of subscription callbacks
        self._subscribers: dict[
            uuid.UUID, dict[str, Callable[[dict[str, Any]], Coroutine[Any, Any, None]]]
        ] = {}
        # responder_profile_id -> last known location cache
        self._last_known_locations: dict[uuid.UUID, dict[str, Any]] = {}

    def subscribe(
        self,
        client_id: str,
        organization_id: uuid.UUID,
        caller: AuthenticatedUser,
        callback: Callable[[dict[str, Any]], Coroutine[Any, Any, None]],
        caller_org_ids: list[uuid.UUID] | None = None,
    ) -> list[dict[str, Any]]:
        """Registers an authorized client subscription and returns last-known locations for replay."""
        # 1. Multi-tenant access verification
        if (
            not caller.is_system_admin
            and caller_org_ids is not None
            and organization_id not in caller_org_ids
        ):
            raise ForbiddenException(
                f"Cross-organization subscription denied: Not authorized for organization '{organization_id}'.",
                code=AppErrorCode.CROSS_TENANT_ACCESS_DENIED,
            )

        if organization_id not in self._subscribers:
            self._subscribers[organization_id] = {}
        self._subscribers[organization_id][client_id] = callback

        # 2. Replay last known locations for this organization
        replay_items: list[dict[str, Any]] = []
        now_utc = datetime.now(UTC)
        for _resp_id, loc_data in self._last_known_locations.items():
            if loc_data.get("organization_id") == organization_id:
                rec_at: datetime = loc_data["recorded_at"]
                if rec_at.tzinfo is None:
                    rec_at = rec_at.replace(tzinfo=UTC)
                age = max(0.0, (now_utc - rec_at).total_seconds())

                is_live = loc_data.get("is_on_duty", True) and (age <= LIVE_THRESHOLD_SECONDS)
                freshness = (
                    LocationFreshness.LIVE.value
                    if is_live
                    else (
                        LocationFreshness.STALE.value
                        if age <= 300.0
                        else LocationFreshness.OFFLINE.value
                    )
                )

                item = {
                    **loc_data,
                    "age_seconds": round(age, 1),
                    "is_live": is_live,
                    "freshness_status": freshness,
                }
                replay_items.append(item)

        return replay_items

    def unsubscribe(self, client_id: str, organization_id: uuid.UUID) -> None:
        """Removes a dashboard subscriber on disconnect."""
        if organization_id in self._subscribers and client_id in self._subscribers[organization_id]:
            del self._subscribers[organization_id][client_id]

    async def broadcast_location_update(
        self,
        organization_id: uuid.UUID,
        responder_profile_id: uuid.UUID,
        location_data: dict[str, Any],
    ) -> int:
        """Broadcasts verified telemetry to authorized organization dispatchers."""
        # Cache as last known location
        now_utc = datetime.now(UTC)
        cached_entry = {
            **location_data,
            "organization_id": organization_id,
            "responder_profile_id": str(responder_profile_id),
            "is_on_duty": True,
        }
        self._last_known_locations[responder_profile_id] = cached_entry

        subs = self._subscribers.get(organization_id, {})
        notified = 0
        message = {
            "type": "LOCATION_UPDATE",
            "data": cached_entry,
            "timestamp": now_utc.isoformat(),
        }

        for callback in list(subs.values()):
            try:
                await callback(message)
                notified += 1
            except Exception:
                pass

        return notified

    async def broadcast_duty_terminated(
        self,
        organization_id: uuid.UUID,
        responder_profile_id: uuid.UUID,
        reason: str = "OFF_DUTY",
    ) -> int:
        """Notifies active dispatch dashboards immediately when a unit terminates duty."""
        # Mark cached location as offline
        if responder_profile_id in self._last_known_locations:
            self._last_known_locations[responder_profile_id]["is_on_duty"] = False
            self._last_known_locations[responder_profile_id]["is_live"] = False
            self._last_known_locations[responder_profile_id]["freshness_status"] = (
                LocationFreshness.OFFLINE.value
            )

        subs = self._subscribers.get(organization_id, {})
        notified = 0
        message = {
            "type": "DUTY_TERMINATED",
            "responder_profile_id": str(responder_profile_id),
            "reason": reason,
            "timestamp": datetime.now(UTC).isoformat(),
        }

        for callback in list(subs.values()):
            try:
                await callback(message)
                notified += 1
            except Exception:
                pass

        return notified

    def clear(self) -> None:
        """Resets in-memory subscriptions and cached locations (used for testing)."""
        self._subscribers.clear()
        self._last_known_locations.clear()


# Global singleton instance
realtime_location_hub = RealtimeLocationManager()
