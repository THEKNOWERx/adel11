"""Unit tests for system health and foundation endpoints."""

import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_health_check_returns_healthy(async_client: AsyncClient) -> None:
    """Verifies that the /health endpoint responds with 200 and standard envelope format."""
    response = await async_client.get("/health")
    assert response.status_code == 200

    payload = response.json()
    assert payload["success"] is True
    assert payload["error"] is None
    assert payload["data"]["status"] == "healthy"
    assert "version" in payload["data"]
    assert "uptimeSeconds" in payload["data"]
    assert payload["data"]["environment"] is not None
