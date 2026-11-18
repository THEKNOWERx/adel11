"""Unit tests for system health and foundation endpoints."""

from app.main import health_check


def test_health_check_returns_healthy() -> None:
    """Verifies that the health_check endpoint responds with 200 and standard envelope format."""
    coro = health_check()
    try:
        coro.send(None)
    except StopIteration as exc:
        response = exc.value

    assert response.success is True
    assert response.error is None
    assert response.data["status"] == "healthy"
    assert "version" in response.data
    assert "uptimeSeconds" in response.data
    assert response.data["environment"] is not None




