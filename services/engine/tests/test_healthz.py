"""Healthcheck tests for the FastAPI engine entrypoint."""

from fastapi.testclient import TestClient

from app.main import app


def test_healthz_returns_ok_payload() -> None:
    """Ensure /healthz responds 200 with structured readiness metadata."""
    with TestClient(app) as client:
        response = client.get("/healthz")

    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "ok"
    assert payload["service"] == "jobsautopilot-engine"
    assert payload["version"] == "0.1.0"
    assert payload["python_version"].startswith("3.12.")
    assert isinstance(payload["timestamp_utc"], str)
