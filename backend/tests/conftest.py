"""Pytest fixtures and test environment setup."""

import pytest
from starlette.testclient import TestClient

from app.main import app


@pytest.fixture
def client() -> TestClient:
    """Provides a synchronous test client for API endpoint integration tests."""
    return TestClient(app, raise_server_exceptions=True)
