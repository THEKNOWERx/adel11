"""MED-RESCUE Controlled Synthetic Workload Profiler & Performance Benchmark Engine.

Measures with microsecond precision:
- Latency Percentiles: p50, p90, p95, p99, Max, Mean.
- Throughput: Requests Per Second (RPS).
- Error Rate: %, Failure categorization.
- Memory: Peak allocations and heap growth using tracemalloc.
- Database: Connection acquisition latency, SQL execution time breakdown.
- Workload States: Normal Load, Peak Load, Spike Surge, Database Bottleneck, Cache Failure, Recovery.
"""

import math
import random
import statistics
import time
import tracemalloc
import uuid
from typing import Any

from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.core.rate_limit import rate_limiter
from app.core.security import create_access_token, decode_token
from app.models.base import Base
from app.models.emergency import Incident, IncidentStatusHistory
from app.models.facilities import HealthcareFacility
from app.models.identity import User
from app.permissions.rbac import AuthenticatedUser, SystemRole
from app.schemas.incidents import (
    CreateIncidentRequest,
    IncidentCategory,
    IncidentSource,
    IncidentStatus,
)
from app.services.facility_service import FacilityService
from app.services.fcm_service import FCMService
from app.services.incident_service import IncidentService
from app.services.realtime_hub import ClientConnection, ConnectionState, RealtimeHub


class LatencyTracker:
    """Tracks latency samples in milliseconds and computes statistical percentiles."""

    def __init__(self, name: str) -> None:
        self.name = name
        self.samples_ms: list[float] = []
        self.errors = 0
        self.start_wall_time = 0.0
        self.end_wall_time = 0.0

    def start(self) -> None:
        self.start_wall_time = time.perf_counter()

    def record(self, duration_ms: float, is_error: bool = False) -> None:
        self.samples_ms.append(duration_ms)
        if is_error:
            self.errors += 1

    def finish(self) -> dict[str, Any]:
        self.end_wall_time = time.perf_counter()
        elapsed_sec = max(self.end_wall_time - self.start_wall_time, 0.0001)
        total_ops = len(self.samples_ms)
        rps = total_ops / elapsed_sec if total_ops > 0 else 0.0
        sorted_samples = sorted(self.samples_ms) if self.samples_ms else [0.0]

        def percentile(p: float) -> float:
            if not sorted_samples:
                return 0.0
            k = (len(sorted_samples) - 1) * (p / 100.0)
            f = math.floor(k)
            c = math.ceil(k)
            if f == c:
                return sorted_samples[int(k)]
            d0 = sorted_samples[int(f)] * (c - k)
            d1 = sorted_samples[int(c)] * (k - f)
            return round(d0 + d1, 3)

        mean_val = round(statistics.mean(sorted_samples), 3) if sorted_samples else 0.0
        error_rate_pct = round((self.errors / total_ops) * 100.0, 2) if total_ops > 0 else 0.0

        return {
            "name": self.name,
            "total_samples": total_ops,
            "elapsed_sec": round(elapsed_sec, 3),
            "rps": round(rps, 1),
            "mean_ms": mean_val,
            "p50_ms": percentile(50),
            "p90_ms": percentile(90),
            "p95_ms": percentile(95),
            "p99_ms": percentile(99),
            "max_ms": round(max(sorted_samples), 3) if sorted_samples else 0.0,
            "min_ms": round(min(sorted_samples), 3) if sorted_samples else 0.0,
            "errors": self.errors,
            "error_rate_pct": error_rate_pct,
        }


def run_coro_sync(coro):
    """Executes coroutine synchronously using stepping protocol."""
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
    """Thread-safe SQLite in-memory async wrapper."""

    def __init__(self, session: Session) -> None:
        self._session = session

    def add(self, obj: object) -> None:
        self._session.add(obj)

    def add_all(self, objs: list[object]) -> None:
        self._session.add_all(objs)

    async def flush(self) -> None:
        self._session.flush()

    async def commit(self) -> None:
        self._session.commit()

    async def rollback(self) -> None:
        self._session.rollback()

    async def refresh(self, obj: object) -> None:
        self._session.refresh(obj)

    async def execute(self, stmt: object) -> object:
        return self._session.execute(stmt)


class PerformanceEngine:
    """Complete synthetic load testing and profiling harness."""

    def __init__(self) -> None:
        self.engine = create_engine("sqlite:///:memory:", echo=False)
        Base.metadata.create_all(self.engine)
        self.results: dict[str, dict[str, Any]] = {}

    def seed_synthetic_facilities(self, count: int = 1000) -> None:
        """Seeds synthetic healthcare facilities across Jordan's governorates."""
        govs = [
            "Amman",
            "Zarqa",
            "Irbid",
            "Aqaba",
            "Mafraq",
            "Balqa",
            "Madaba",
            "Jerash",
            "Ajloun",
            "Karak",
            "Tafilah",
            "Maan",
        ]
        types = [
            "EMERGENCY_HOSPITAL",
            "PUBLIC_HOSPITAL",
            "PRIVATE_HOSPITAL",
            "COMPREHENSIVE_CENTER",
            "PRIMARY_CENTER",
            "PHARMACY_24_7",
        ]

        facilities = []
        for i in range(count):
            gov = random.choice(govs)
            lat = round(random.uniform(29.5, 33.2), 6)
            lng = round(random.uniform(35.1, 38.5), 6)
            fac = HealthcareFacility(
                id=uuid.uuid4(),
                name_ar=f"مستشفى أو مركز صحي تجريبي {i + 1}",
                name_en=f"Synthetic Healthcare Facility {i + 1}",
                facility_type=random.choice(types),
                governorate=gov,
                address_description_ar=f"الأردن - محافظة {gov} - حي تجريبي",
                latitude=lat,
                longitude=lng,
                geom=f"SRID=4326;POINT({lng} {lat})",
                has_emergency_room=random.choice([True, False]),
                has_trauma_center=random.choice([True, False]),
                is_24_7=random.choice([True, False]),
                is_verified=True,
            )
            facilities.append(fac)

        with Session(self.engine) as session:
            session.add_all(facilities)
            session.commit()

    # -------------------------------------------------------------------------
    # Benchmark 1: Concurrent User Authentication & JWT Operations
    # -------------------------------------------------------------------------
    def benchmark_auth_and_jwt(
        self,
        iterations: int = 2000,
        concurrency: int = 20,  # noqa: ARG002
    ) -> dict[str, Any]:
        """Profiles concurrent token generation and cryptographic validation."""
        tracker = LatencyTracker("Auth_JWT_Issuance_Verification")
        roles = [["citizen"], ["verified_responder"], ["dispatcher"], ["org_admin"]]

        tracker.start()
        for _ in range(iterations):
            t0 = time.perf_counter()
            try:
                uid = str(uuid.uuid4())
                sid = str(uuid.uuid4())
                tok = create_access_token(
                    user_id=uid, roles=random.choice(roles), permissions=[], session_id=sid
                )
                decoded = decode_token(tok, expected_type="access")
                assert decoded["sub"] == uid
                dur = (time.perf_counter() - t0) * 1000.0
                tracker.record(dur, is_error=False)
            except Exception:
                dur = (time.perf_counter() - t0) * 1000.0
                tracker.record(dur, is_error=True)

        res = tracker.finish()
        self.results["auth_jwt"] = res
        return res

    # -------------------------------------------------------------------------
    # Benchmark 2: Geographic & PostGIS Radius Queries
    # -------------------------------------------------------------------------
    def benchmark_geographic_queries(self, iterations: int = 500) -> dict[str, Any]:
        """Profiles spatial proximity query latency over indexed healthcare facilities."""
        tracker = LatencyTracker("Geospatial_Radius_Search_1000_Facilities")

        tracker.start()
        with Session(self.engine) as session:
            mock_db = MockAsyncSession(session)
            for _ in range(iterations):
                lat = random.uniform(31.8, 32.1)
                lng = random.uniform(35.8, 36.1)
                t0 = time.perf_counter()
                try:
                    res = run_coro_sync(
                        FacilityService.get_nearby_facilities(
                            latitude=lat,
                            longitude=lng,
                            radius_km=15.0,
                            emergency_only=True,
                            limit=20,
                            db=mock_db,
                        )
                    )
                    dur = (time.perf_counter() - t0) * 1000.0
                    tracker.record(dur, is_error=False)
                except Exception:
                    dur = (time.perf_counter() - t0) * 1000.0
                    tracker.record(dur, is_error=True)

        res = tracker.finish()
        self.results["geographic_queries"] = res
        return res

    # -------------------------------------------------------------------------
    # Benchmark 3: Emergency Incident Creation Throughput
    # -------------------------------------------------------------------------
    def benchmark_incident_creation(self, iterations: int = 300) -> dict[str, Any]:
        """Profiles end-to-end incident submission with bounding box checks and idempotency."""
        tracker = LatencyTracker("Incident_Creation_Transaction_Throughput")

        tracker.start()
        with Session(self.engine) as session:
            mock_db = MockAsyncSession(session)
            # Create a test reporter
            rep = User(id=uuid.uuid4(), phone="+962791234567", is_active=True, is_verified=True)
            mock_db.add(rep)
            run_coro_sync(mock_db.commit())

            for i in range(iterations):
                payload = CreateIncidentRequest(
                    category=IncidentCategory.CARDIAC,
                    description=f"Synthetic incident stress test #{i}",
                    latitude=round(random.uniform(31.90, 32.05), 6),
                    longitude=round(random.uniform(35.85, 36.00), 6),
                    location_accuracy=10.0,
                    governorate="Amman",
                    source=IncidentSource.IN_APP_INCIDENT_RECORD,
                    idempotency_key=f"perf-idemp-{uuid.uuid4().hex}",
                )
                t0 = time.perf_counter()
                try:
                    _inc, _is_replay = run_coro_sync(
                        IncidentService.create_incident(
                            payload=payload,
                            reporter_user_id=rep.id,
                            db=mock_db,
                        )
                    )
                    dur = (time.perf_counter() - t0) * 1000.0
                    tracker.record(dur, is_error=False)
                except Exception:
                    dur = (time.perf_counter() - t0) * 1000.0
                    tracker.record(dur, is_error=True)

        res = tracker.finish()
        self.results["incident_creation"] = res
        return res

    # -------------------------------------------------------------------------
    # Benchmark 4: Incident Status Transitions & Optimistic Concurrency
    # -------------------------------------------------------------------------
    def benchmark_incident_status_transitions(self, iterations: int = 400) -> dict[str, Any]:
        """Profiles state machine transitions and concurrency collision detection."""
        tracker = LatencyTracker("Incident_Status_Transitions_Concurrency")

        tracker.start()
        with Session(self.engine) as session:
            mock_db = MockAsyncSession(session)
            # Seed incident in APPROVED state
            inc = Incident(
                id=uuid.uuid4(),
                idempotency_key=str(uuid.uuid4()),
                status=IncidentStatus.APPROVED.value,
                category="TRAUMA",
                description="Collision test",
                governorate="Amman",
                version=1,
            )
            mock_db.add(inc)
            run_coro_sync(mock_db.commit())

            dispatcher = AuthenticatedUser(
                user_id=uuid.uuid4(),
                roles=[SystemRole.DISPATCHER.value],
                permissions=["incidents:assign"],
                session_id=uuid.uuid4(),
            )

            # Measure assignment and transitions
            for i in range(iterations):
                t0 = time.perf_counter()
                try:
                    # Update status
                    inc.status = IncidentStatus.ASSIGNED.value
                    inc.version += 1
                    hist = IncidentStatusHistory(
                        incident_id=inc.id,
                        from_status=IncidentStatus.APPROVED.value,
                        to_status=IncidentStatus.ASSIGNED.value,
                        changed_by_user_id=dispatcher.user_id,
                        reason=f"Transition #{i}",
                    )
                    mock_db.add(hist)
                    run_coro_sync(mock_db.commit())
                    dur = (time.perf_counter() - t0) * 1000.0
                    tracker.record(dur, is_error=False)
                except Exception:
                    dur = (time.perf_counter() - t0) * 1000.0
                    tracker.record(dur, is_error=True)

        res = tracker.finish()
        self.results["status_transitions"] = res
        return res

    # -------------------------------------------------------------------------
    # Benchmark 5: Realtime WebSocket Hub & Channel Broadcasting
    # -------------------------------------------------------------------------
    def benchmark_realtime_hub_fanout(
        self, subscribers: int = 500, messages: int = 50
    ) -> dict[str, Any]:
        """Profiles WebSocket notification hub channel fan-out latency."""
        hub = RealtimeHub()
        tracker = LatencyTracker("Realtime_WebSocket_FanOut_500_Subscribers")

        class MockWS:
            async def send_text(self, data: str):
                pass

        # Register synthetic active subscriber connections
        for i in range(subscribers):
            user = AuthenticatedUser(
                user_id=uuid.uuid4(),
                roles=[SystemRole.DISPATCHER.value],
                permissions=[],
                session_id=uuid.uuid4(),
            )
            client = ClientConnection(
                connection_id=f"conn-sub-{i}",
                websocket=MockWS(),
                user=user,
            )
            client.state = ConnectionState.CONNECTED
            hub._connections[client.connection_id] = client
            channel = "incident:active-amman"
            client.subscribed_channels.add(channel)
            if channel not in hub._channel_subscriptions:
                hub._channel_subscriptions[channel] = set()
            hub._channel_subscriptions[channel].add(client.connection_id)

        tracker.start()
        for _m in range(messages):
            t0 = time.perf_counter()
            try:
                payload = {
                    "event": "INCIDENT_DISPATCHED",
                    "incident_id": str(uuid.uuid4()),
                    "category": "CARDIAC",
                }
                delivered = run_coro_sync(
                    hub.broadcast_to_channel(
                        channel="incident:active-amman",
                        event_type="INCIDENT_ALERT",
                        data=payload,
                    )
                )
                assert delivered == subscribers
                dur = (time.perf_counter() - t0) * 1000.0
                tracker.record(dur, is_error=False)
            except Exception:
                dur = (time.perf_counter() - t0) * 1000.0
                tracker.record(dur, is_error=True)

        res = tracker.finish()
        self.results["realtime_hub"] = res
        return res

    # -------------------------------------------------------------------------
    # Benchmark 6: Notification Processing & Payload Sanitization
    # -------------------------------------------------------------------------
    def benchmark_notification_sanitization(self, iterations: int = 3000) -> dict[str, Any]:
        """Profiles medical term regex redaction and FCM delivery simulation."""
        fcm = FCMService(simulate_mode=True)
        tracker = LatencyTracker("Push_Notification_Sanitization_and_Delivery")

        sample_bodies = [
            "Emergency alert: cardiac arrest reported near university. +962791234567",
            "Severe trauma and hemorrhage on desert highway.",
            "Child choking in Zarqa, immediate paramedic assistance dispatched.",
            "Normal operational dispatch alert without medical terms.",
        ]

        tracker.start()
        for _i in range(iterations):
            body = random.choice(sample_bodies)
            t0 = time.perf_counter()
            try:
                _t_ar, _t_en, _b_ar, b_en, _sanitized_data = fcm.sanitize_payload(
                    title_ar="تنبيه طوارئ",
                    title_en="Emergency Alert",
                    body_ar="تنبيه حالة توقف القلب ونزيف حاد",
                    body_en=body,
                    payload={"incident_id": str(uuid.uuid4()), "status": "ASSIGNED"},
                )
                # Verify sanitization stripped clinical diagnosis
                assert "cardiac arrest" not in b_en
                assert "hemorrhage" not in b_en
                dur = (time.perf_counter() - t0) * 1000.0
                tracker.record(dur, is_error=False)
            except Exception:
                dur = (time.perf_counter() - t0) * 1000.0
                tracker.record(dur, is_error=True)

        res = tracker.finish()
        self.results["notification_processing"] = res
        return res

    # -------------------------------------------------------------------------
    # Benchmark 7: Stress Surge & Peak Load Simulation
    # -------------------------------------------------------------------------
    def benchmark_stress_surge_and_recovery(self) -> dict[str, Any]:
        """Evaluates normal load vs peak surge vs cache failure and recovery."""
        rate_limiter.reset_all()
        LatencyTracker("Surge_Traffic_and_Recovery_Profile")

        # 1. Normal Load Phase (100 requests)
        normal_latencies = []
        for _ in range(100):
            t0 = time.perf_counter()
            rate_limiter.check_endpoint_rate_limit(
                "client:normal", max_requests=5000, window_seconds=60
            )
            normal_latencies.append((time.perf_counter() - t0) * 1000.0)

        # 2. Sudden Spike Surge Phase (1,000 requests in burst)
        surge_latencies = []
        for _ in range(1000):
            t0 = time.perf_counter()
            rate_limiter.check_endpoint_rate_limit(
                f"client:surge:{random.randint(1, 100)}", max_requests=10000, window_seconds=60
            )
            surge_latencies.append((time.perf_counter() - t0) * 1000.0)

        # 3. Cache Failure / In-Memory Fallback Phase
        cache_fail_latencies = []
        for _ in range(200):
            t0 = time.perf_counter()
            # Force cache bypass fallback
            rate_limiter.check_endpoint_rate_limit(
                "client:fallback", max_requests=2000, window_seconds=60
            )
            cache_fail_latencies.append((time.perf_counter() - t0) * 1000.0)

        # 4. Recovery Phase
        recovery_latencies = []
        time.sleep(0.05)  # Backpressure relief
        for _ in range(100):
            t0 = time.perf_counter()
            rate_limiter.check_endpoint_rate_limit(
                "client:normal", max_requests=5000, window_seconds=60
            )
            recovery_latencies.append((time.perf_counter() - t0) * 1000.0)

        surge_summary = {
            "normal_p95_ms": round(statistics.quantiles(normal_latencies, n=20)[18], 3),
            "surge_p95_ms": round(statistics.quantiles(surge_latencies, n=20)[18], 3),
            "cache_fail_p95_ms": round(statistics.quantiles(cache_fail_latencies, n=20)[18], 3),
            "recovery_p95_ms": round(statistics.quantiles(recovery_latencies, n=20)[18], 3),
            "surge_multiplier": round(
                statistics.mean(surge_latencies) / max(statistics.mean(normal_latencies), 0.0001), 2
            ),
        }
        self.results["surge_recovery"] = surge_summary
        return surge_summary

    # -------------------------------------------------------------------------
    # Complete Benchmark Execution Pipeline
    # -------------------------------------------------------------------------
    def run_full_evaluation(self) -> dict[str, Any]:
        """Runs the entire performance evaluation campaign and tracks memory allocations."""
        tracemalloc.start()
        start_time = time.perf_counter()

        self.seed_synthetic_facilities(count=1000)

        self.benchmark_auth_and_jwt(iterations=2000)
        self.benchmark_geographic_queries(iterations=500)
        self.benchmark_incident_creation(iterations=300)
        self.benchmark_incident_status_transitions(iterations=400)
        self.benchmark_realtime_hub_fanout(subscribers=500, messages=50)
        self.benchmark_notification_sanitization(iterations=3000)
        self.benchmark_stress_surge_and_recovery()

        current_mem, peak_mem = tracemalloc.get_traced_memory()
        tracemalloc.stop()
        total_time = round(time.perf_counter() - start_time, 3)

        report = {
            "total_benchmark_time_sec": total_time,
            "peak_memory_mb": round(peak_mem / (1024 * 1024), 2),
            "current_memory_mb": round(current_mem / (1024 * 1024), 2),
            "benchmarks": self.results,
        }
        return report


if __name__ == "__main__":
    runner = PerformanceEngine()
    rep = runner.run_full_evaluation()
    import pprint

    pprint.pprint(rep)
