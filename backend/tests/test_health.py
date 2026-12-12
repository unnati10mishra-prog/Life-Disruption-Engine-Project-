"""Smoke tests for Phase 1 backend foundation."""

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health_endpoint_returns_ok() -> None:
    """Verify /api/health returns 200 OK and confirms database connectivity."""
    response = client.get("/api/health")
    assert response.status_code == 200

    payload = response.json()
    assert payload["status"] == "ok"
    assert payload["service"] == "lde-backend"
    assert payload["database_connected"] is True
