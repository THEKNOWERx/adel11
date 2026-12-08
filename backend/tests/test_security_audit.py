"""Comprehensive Application Security & Penetration Defense Test Suite for MED-RESCUE Jordan.

Validates:
1. Defensive HTTP Security Headers (CSP, HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy).
2. Request Payload Size Guardrails (HTTP 413 on oversized requests).
3. Sliding Window IP Rate Limiting (HTTP 429 upon threshold breach).
4. Multi-Tenant Cross-Organization IDOR Access Controls.
5. SQL Injection Resilience (Parameterized ORM queries safely handle metacharacters).
6. Controlled Data Ingestion & Malformed JSON Protection.
7. Real-Time WebSocket Connection Concurrency Protection.
"""

import json
import uuid

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from starlette.requests import Request
from starlette.responses import Response

from app.core.errors import (
    AppErrorCode,
    BadRequestException,
    ForbiddenException,
    RateLimitException,
)
from app.core.rate_limit import rate_limiter
from app.main import correlation_and_security_headers_middleware
from app.models.base import Base
from app.models.emergency import Incident
from app.models.identity import Organization, OrganizationMember, User
from app.permissions.rbac import AuthenticatedUser, SystemRole
from app.schemas.incidents import IncidentStatus
from app.services.incident_service import IncidentService
from app.services.ingestion_service import FacilityIngestionService
from app.services.realtime_hub import RealtimeHub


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
    """Async wrapper around SQLite in-memory session for deterministic testing."""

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

    async def refresh(self, obj: object) -> None:
        self._session.refresh(obj)

    async def execute(self, stmt: object) -> object:
        return self._session.execute(stmt)


@pytest.fixture(autouse=True)
def reset_rate_limits():
    """Resets all rate limit stores between security tests to prevent interference."""
    rate_limiter.reset_all()
    yield
    rate_limiter.reset_all()


@pytest.fixture
def mock_db():
    """Provides an isolated in-memory SQLite database session."""
    engine = create_engine("sqlite:///:memory:", echo=False)
    Base.metadata.create_all(engine)
    with Session(engine) as session:
        yield MockAsyncSession(session)
    engine.dispose()


def test_security_headers_enforcement():
    """Verifies that all defensive HTTP security headers are injected into API responses."""
    scope = {
        "type": "http",
        "method": "GET",
        "path": "/api/v1/incidents",
        "headers": [
            (b"host", b"testserver"),
            (b"x-correlation-id", b"sec-test-corr-456"),
        ],
        "client": ("127.0.0.1", 12345),
    }

    async def recv():
        return {"type": "http.request", "body": b"", "more_body": False}

    request = Request(scope, recv)

    async def call_next(req):
        return Response(content="ok", media_type="text/plain")

    response = run_coroutine(correlation_and_security_headers_middleware(request, call_next))

    headers = response.headers
    assert headers.get("X-Content-Type-Options") == "nosniff"
    assert headers.get("X-Frame-Options") == "DENY"
    assert "max-age=31536000" in headers.get("Strict-Transport-Security", "")
    assert "default-src 'none'" in headers.get("Content-Security-Policy", "")
    assert headers.get("Referrer-Policy") == "strict-origin-when-cross-origin"
    assert "geolocation=(self)" in headers.get("Permissions-Policy", "")
    assert headers.get("X-XSS-Protection") == "0"
    assert headers.get("Cache-Control") == "no-store, max-age=0"
    assert headers.get("X-Correlation-ID") == "sec-test-corr-456"


def test_request_payload_size_limit_413():
    """Verifies that requests exceeding the 10MB payload size limit are rejected with HTTP 413."""
    oversized_length = 12 * 1024 * 1024  # 12 MB
    scope = {
        "type": "http",
        "method": "POST",
        "path": "/api/v1/auth/otp/request",
        "headers": [
            (b"host", b"testserver"),
            (b"content-length", str(oversized_length).encode()),
        ],
        "client": ("127.0.0.1", 12345),
    }

    async def recv():
        return {"type": "http.request", "body": b"", "more_body": False}

    request = Request(scope, recv)

    async def call_next(req):
        return Response(content="ok", media_type="text/plain")

    response = run_coroutine(correlation_and_security_headers_middleware(request, call_next))

    assert response.status_code == 413
    body = json.loads(response.body.decode())
    assert body["success"] is False
    assert body["error"]["code"] == "PAYLOAD_TOO_LARGE"


def test_sliding_window_ip_rate_limiting_429():
    """Verifies that exceeding the sliding-window rate limit triggers an HTTP 429 response."""
    test_ip = "192.168.1.100"
    limit_key = f"ip_global:{test_ip}"

    # Consume available request quota
    for _ in range(300):
        rate_limiter.check_endpoint_rate_limit(limit_key, max_requests=300, window_seconds=60)

    # The 301st request from this IP must trigger HTTP 429
    with pytest.raises(RateLimitException) as exc_info:
        rate_limiter.check_endpoint_rate_limit(limit_key, max_requests=300, window_seconds=60)

    assert exc_info.value.status_code == 429
    assert exc_info.value.code == AppErrorCode.RATE_LIMITED


def test_cross_tenant_idor_incident_isolation(mock_db: MockAsyncSession):
    """Verifies that an Organization Administrator from Org A cannot view an incident assigned to Org B."""
    # 1. Create two separate organizations
    org_a = Organization(
        name_ar="جمعية الهلال الأحمر الأردني",
        name_en="Jordan Red Crescent",
        org_type="RED_CRESCENT",
        code="JRC-TEST-01",
        is_active=True,
    )
    org_b = Organization(
        name_ar="مستشفى الخدمات الطبية الملكية",
        name_en="Royal Medical Services",
        org_type="ROYAL_MEDICAL_SERVICES",
        code="RMS-TEST-02",
        is_active=True,
    )
    mock_db.add_all([org_a, org_b])
    run_coroutine(mock_db.flush())

    # 2. Create User belonging to Org A
    user_a = User(phone="+962791111111", is_active=True, is_verified=True)
    mock_db.add(user_a)
    run_coroutine(mock_db.flush())

    member_a = OrganizationMember(
        user_id=user_a.id,
        organization_id=org_a.id,
        membership_role="ADMIN",
        is_active=True,
    )
    mock_db.add(member_a)

    # 3. Create Incident assigned to Org B
    incident_b = Incident(
        idempotency_key=str(uuid.uuid4()),
        category="CARDIAC",
        description="Cardiac event in Shmeisani",
        governorate="Amman",
        status=IncidentStatus.ASSIGNED.value,
        assigned_organization_id=org_b.id,
    )
    mock_db.add(incident_b)
    run_coroutine(mock_db.commit())

    # 4. Caller principal context for User A (Org Admin of Org A)
    caller_a = AuthenticatedUser(
        user_id=user_a.id,
        roles=[SystemRole.ORG_ADMIN.value],
        permissions=["incidents:read"],
        session_id=uuid.uuid4(),
    )

    # 5. Attempt to access Incident B -> Must raise Cross-Tenant ForbiddenException
    with pytest.raises(ForbiddenException) as exc_info:
        run_coroutine(
            IncidentService.get_incident(
                incident_id=incident_b.id,
                caller=caller_a,
                db=mock_db,
            )
        )

    assert exc_info.value.code == AppErrorCode.CROSS_TENANT_ACCESS_DENIED

    # 6. Attempt to list incidents -> Must not return Incident B
    incidents, total = run_coroutine(
        IncidentService.list_incidents(
            caller=caller_a,
            db=mock_db,
        )
    )
    assert total == 0
    assert len(incidents) == 0


def test_sql_injection_resilience(mock_db: MockAsyncSession):
    """Verifies that malicious SQL metacharacters injected into query parameters are safely handled."""
    inc = Incident(
        idempotency_key=str(uuid.uuid4()),
        category="CHOKING",
        description="Airway obstruction emergency",
        governorate="Amman",
        status=IncidentStatus.SUBMITTED.value,
    )
    mock_db.add(inc)
    run_coroutine(mock_db.commit())

    admin_caller = AuthenticatedUser(
        user_id=uuid.uuid4(),
        roles=[SystemRole.SYSTEM_ADMIN.value],
        permissions=["incidents:read"],
        session_id=uuid.uuid4(),
    )

    # Malicious SQL payloads targeting category or governorate filters
    sqli_payloads = [
        "' OR 1=1 --",
        "Amman' UNION SELECT null, null, null--",
        "'; DROP TABLE incidents; --",
        "' OR '1'='1",
    ]

    for payload in sqli_payloads:
        incidents, total = run_coroutine(
            IncidentService.list_incidents(
                caller=admin_caller,
                governorate=payload,
                db=mock_db,
            )
        )
        assert total == 0
        assert len(incidents) == 0

    # Ensure table was not compromised
    _incidents_all, total_all = run_coroutine(
        IncidentService.list_incidents(
            caller=admin_caller,
            db=mock_db,
        )
    )
    assert total_all == 1


def test_geojson_malformed_input_protection():
    """Verifies that uploading malformed JSON raises a clean 400 BadRequestException instead of a 500 crash."""
    malformed_json_strings = [
        "{ invalid_json: true, ",
        "FeatureCollection",
        "[{'type': 'Point'}",
        "",
    ]

    for malformed in malformed_json_strings:
        with pytest.raises(BadRequestException) as exc_info:
            FacilityIngestionService.parse_geojson(malformed)

        assert exc_info.value.code == AppErrorCode.VALIDATION_ERROR


def test_websocket_concurrency_limit_protection():
    """Verifies that a user cannot exceed the maximum concurrent WebSocket connections limit."""
    hub = RealtimeHub(buffer_size=50, max_connections_per_user=3)
    user_id = uuid.uuid4()
    test_user = AuthenticatedUser(
        user_id=user_id,
        roles=[SystemRole.CITIZEN.value],
        permissions=[],
        session_id=uuid.uuid4(),
    )

    class MockWebSocket:
        async def send_text(self, text: str):
            pass

    # Open 3 connections (allowed limit)
    c1 = run_coroutine(hub.register_connection(MockWebSocket(), test_user))
    run_coroutine(hub.register_connection(MockWebSocket(), test_user))
    run_coroutine(hub.register_connection(MockWebSocket(), test_user))
    assert len(hub._user_connections[user_id]) == 3

    # Attempt 4th connection -> must raise RateLimitException
    with pytest.raises(RateLimitException) as exc_info:
        run_coroutine(hub.register_connection(MockWebSocket(), test_user))

    assert exc_info.value.code == AppErrorCode.RATE_LIMITED

    # Unregister one connection -> 4th connection now permitted
    run_coroutine(hub.unregister_connection(c1.connection_id))
    assert len(hub._user_connections[user_id]) == 2
    run_coroutine(hub.register_connection(MockWebSocket(), test_user))
    assert len(hub._user_connections[user_id]) == 3
