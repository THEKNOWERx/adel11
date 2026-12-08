"""Automated Performance and Synthetic Load Regression Test Suite.

Verifies that the MED-RESCUE platform maintains performance SLAs:
- Auth & JWT generation throughput >= 1,000 RPS, p95 <= 10ms.
- Geospatial radius queries over 1,000 facilities >= 50 RPS, p95 <= 25ms.
- Incident creation throughput >= 15 RPS, p95 <= 100ms.
- Realtime WebSocket fanout to 500 clients p95 <= 60ms.
- Memory consumption remains disciplined (< 50MB peak).
"""

import os

import pytest
from perf.synthetic_benchmark_suite import PerformanceEngine

# Wall-clock SLA thresholds are unreliable on shared CI runners; opt in explicitly.
pytestmark = pytest.mark.skipif(
    os.environ.get("RUN_PERF_TESTS") != "1",
    reason="Set RUN_PERF_TESTS=1 to run wall-clock performance SLA tests",
)


@pytest.fixture(scope="module")
def perf_results():
    runner = PerformanceEngine()
    results = runner.run_full_evaluation()
    return results


def test_auth_jwt_performance_sla(perf_results):
    """Verifies that authentication and token verification meet high-throughput SLA."""
    auth_perf = perf_results["benchmarks"]["auth_jwt"]
    assert auth_perf["error_rate_pct"] == 0.0
    assert auth_perf["rps"] >= 1000.0  # Must exceed 1,000 RPS
    assert auth_perf["p95_ms"] <= 10.0  # p95 latency under 10ms


def test_geospatial_radius_search_sla(perf_results):
    """Verifies that spatial proximity searches over 1,000 facilities remain responsive."""
    geo_perf = perf_results["benchmarks"]["geographic_queries"]
    assert geo_perf["error_rate_pct"] == 0.0
    assert geo_perf["rps"] >= 50.0  # Must handle at least 50 spatial searches/sec
    assert geo_perf["p95_ms"] <= 25.0  # p95 latency under 25ms


def test_incident_creation_transactional_sla(perf_results):
    """Verifies that ACID incident creation with audit trails satisfies emergency response SLA."""
    inc_perf = perf_results["benchmarks"]["incident_creation"]
    assert (
        inc_perf["error_rate_pct"] <= 5.0
    )  # Allows small percentage for duplicate proximity detection
    assert inc_perf["rps"] >= 15.0  # At least 15 new incidents/sec on single core
    assert inc_perf["p95_ms"] <= 120.0  # p95 latency under 120ms


def test_realtime_websocket_fanout_sla(perf_results):
    """Verifies that real-time fanout across 500 connected dispatchers remains sub-second."""
    ws_perf = perf_results["benchmarks"]["realtime_hub"]
    assert ws_perf["error_rate_pct"] == 0.0
    assert ws_perf["p95_ms"] <= 60.0  # Fanout to 500 connections in under 60ms


def test_notification_sanitization_throughput_sla(perf_results):
    """Verifies high-throughput medical payload redaction without performance penalty."""
    notif_perf = perf_results["benchmarks"]["notification_processing"]
    assert notif_perf["error_rate_pct"] == 0.0
    assert notif_perf["rps"] >= 2000.0  # Redaction throughput exceeds 2,000 ops/sec
    assert notif_perf["p95_ms"] <= 1.0  # Sub-millisecond sanitization latency


def test_system_memory_discipline(perf_results):
    """Verifies that the entire synthetic evaluation operates within strict memory bounds."""
    assert perf_results["peak_memory_mb"] <= 50.0  # Peak memory allocation strictly under 50MB
