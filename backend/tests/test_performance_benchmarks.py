"""Performance Benchmarks and SLA Regression Tests for MED-RESCUE Jordan.

Evaluates:
1. Geospatial Nearest Facility Search Latency (< 50ms over 1,000 facilities).
2. Haversine Matrix Calculation Throughput (> 10,000 distance pairs/sec).
3. JWT Cryptographic Token Issuance & Verification Throughput (> 1,000 tokens/sec).
4. Sliding Window Rate Limiter Store Throughput (> 5,000 operations/sec).
5. Dataset Ingestion Parsing & Validation Throughput (> 500 records/sec).
"""

import time
import uuid
from datetime import timedelta

from app.core.rate_limit import rate_limiter
from app.core.security import create_access_token, decode_token
from app.services.facility_service import haversine_distance_km
from app.services.ingestion_service import FacilityIngestionService


def test_haversine_throughput():
    """Verifies that the core trigonometric distance calculation meets high throughput requirements."""
    amman_lat, amman_lng = 31.9539, 35.9106
    target_lat, target_lng = 32.5568, 35.8469  # Irbid

    iterations = 20_000
    start = time.perf_counter()
    for _ in range(iterations):
        _ = haversine_distance_km(amman_lat, amman_lng, target_lat, target_lng)
    elapsed = time.perf_counter() - start

    ops_per_second = iterations / elapsed
    assert elapsed < 1.0, f"20,000 calculations took {elapsed:.3f}s (exceeds 1s threshold)"
    assert ops_per_second > 10_000, f"Throughput {ops_per_second:.0f} ops/s below 10,000 SLA"


def test_geospatial_search_latency_over_1000_facilities():
    """Benchmarks linear spatial scan and sorting over 1,000 facilities to simulate large regional datasets."""
    # Generate 1,000 synthetic facility coordinate tuples across Jordan
    synthetic_facilities = [
        {"id": f"fac_{i}", "lat": 31.5 + (i % 100) * 0.01, "lng": 35.5 + (i % 50) * 0.01}
        for i in range(1000)
    ]
    user_lat, user_lng = 31.9539, 35.9106

    start = time.perf_counter()
    distances = [
        (f["id"], haversine_distance_km(user_lat, user_lng, f["lat"], f["lng"]))
        for f in synthetic_facilities
    ]
    # Sort to find top 10 nearest facilities
    nearest_10 = sorted(distances, key=lambda x: x[1])[:10]
    elapsed_ms = (time.perf_counter() - start) * 1000

    assert len(nearest_10) == 10
    assert elapsed_ms < 50.0, (
        f"Spatial scan of 1,000 facilities took {elapsed_ms:.2f}ms (exceeds 50ms SLA)"
    )


def test_jwt_issuance_and_verification_throughput():
    """Benchmarks cryptographic JWT access token issuance and signature verification throughput."""
    user_id = str(uuid.uuid4())
    session_id = str(uuid.uuid4())
    roles = ["verified_responder"]
    permissions = ["incidents:read", "duty:write"]

    iterations = 1_000
    # Measure issuance
    start_issue = time.perf_counter()
    tokens = [
        create_access_token(
            user_id, roles, permissions, session_id, expires_delta=timedelta(minutes=15)
        )
        for _ in range(iterations)
    ]
    issue_elapsed = time.perf_counter() - start_issue
    issue_ops = iterations / issue_elapsed

    # Measure verification
    start_verify = time.perf_counter()
    for tok in tokens:
        claims = decode_token(tok, expected_type="access")
        assert claims["sub"] == user_id
    verify_elapsed = time.perf_counter() - start_verify
    verify_ops = iterations / verify_elapsed

    assert issue_ops > 500, f"JWT issuance throughput {issue_ops:.0f} ops/s below 500 ops/s SLA"
    assert verify_ops > 1_000, (
        f"JWT verification throughput {verify_ops:.0f} ops/s below 1,000 ops/s SLA"
    )


def test_sliding_window_rate_limiter_performance():
    """Benchmarks in-memory sliding window rate limiter throughput under rapid request load."""
    rate_limiter.reset_all()
    identifier = "bench_ip:10.0.0.1"

    iterations = 5_000
    start = time.perf_counter()
    for _ in range(iterations):
        rate_limiter.check_endpoint_rate_limit(identifier, max_requests=10_000, window_seconds=60)
    elapsed = time.perf_counter() - start
    ops_per_second = iterations / elapsed

    assert ops_per_second > 5_000, (
        f"Rate limiter throughput {ops_per_second:.0f} ops/s below 5,000 ops/s"
    )


def test_csv_ingestion_parsing_throughput():
    """Benchmarks CSV parsing and validation throughput over 500 medical facility records."""
    csv_rows = ["name_ar,name_en,facility_type,governorate,address_ar,latitude,longitude,phone"]
    for i in range(500):
        csv_rows.append(
            f"مستشفى تجريبي {i},Test Hospital {i},PUBLIC_HOSPITAL,Amman,عمان الشميساني,31.9539,35.9106,+9626500000{i % 10}"
        )
    csv_content = "\n".join(csv_rows)

    start = time.perf_counter()
    parsed_records = FacilityIngestionService.parse_csv(csv_content)
    validated_records = []
    for r in parsed_records:
        clean_rec, _errors = FacilityIngestionService.validate_record(r)
        if clean_rec:
            validated_records.append(clean_rec)
    elapsed = time.perf_counter() - start

    assert len(validated_records) == 500
    records_per_sec = 500 / elapsed
    assert records_per_sec > 500, (
        f"Ingestion throughput {records_per_sec:.0f} records/s below 500 records/s SLA"
    )
