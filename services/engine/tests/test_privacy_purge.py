"""Purge planning (offline) and live execute against local Postgres on :5433."""

from __future__ import annotations

import hashlib
import uuid

import psycopg
import pytest

from app.routers.privacy_purge import PURGE_CONFIRM, PurgeBody, execute_purge, privacy_purge_execute, purge_plan

LOCAL_PG_DSN = "postgresql://postgres:postgres_dev_only@127.0.0.1:5433/jobsautopilot"
PROOF_EMAIL = "pmo-purge-proof@example.com"
DECOY_EMAIL = "pmo-purge-decoy@example.com"


def test_rejects_wrong_confirm() -> None:
    result = purge_plan("delete_me", "user@example.com", "11111111-1111-4111-8111-111111111111")
    assert result["ok"] is False
    assert result["error"] == "CONFIRM_REQUIRED"


def test_plan_includes_r2_audit_and_zero_rows() -> None:
    email = "purge@example.com"
    user_id = "22222222-2222-4222-8222-222222222222"
    result = purge_plan(PURGE_CONFIRM, email, user_id)
    assert result["ok"] is True
    assert result["r2_prefix"] == f"users/{user_id}/"
    assert result["user_rows_remaining"] == 0
    assert result["audit_receipt"]["email_sha256"] == hashlib.sha256(email.encode()).hexdigest()
    assert result["audit_receipt"]["scope"] == "full_account_erasure"
    assert result["audit_receipt"]["timestamp"]


def _insert_user(conn: psycopg.Connection, email: str) -> str:
    user_id = str(uuid.uuid4())
    with conn.cursor() as cur:
        cur.execute(
            """
            INSERT INTO users (id, email, full_name)
            VALUES (%s, %s, %s)
            """,
            (user_id, email, "Purge Test User"),
        )
    return user_id


def _delete_by_emails(conn: psycopg.Connection, *emails: str) -> None:
    with conn.cursor() as cur:
        for email in emails:
            cur.execute("DELETE FROM users WHERE email = %s", (email,))


def _user_exists(conn: psycopg.Connection, user_id: str) -> bool:
    with conn.cursor() as cur:
        cur.execute("SELECT 1 FROM users WHERE id = %s", (user_id,))
        return cur.fetchone() is not None


def test_http_execute_stays_disabled_without_flag(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("PURGE_EXECUTE", raising=False)
    body = PurgeBody(
        confirm=PURGE_CONFIRM,
        email="a@b.co",
        user_id="11111111-1111-4111-8111-111111111111",
    )
    assert privacy_purge_execute(body)["error"] == "EXECUTE_DISABLED"


@pytest.mark.integration_db
def test_execute_purge_live_postgres() -> None:
    try:
        conn = psycopg.connect(LOCAL_PG_DSN, autocommit=True)
    except psycopg.OperationalError as exc:
        pytest.skip(f"local Postgres unavailable: {exc}")
    try:
        _delete_by_emails(conn, PROOF_EMAIL, DECOY_EMAIL)
        proof_id = _insert_user(conn, PROOF_EMAIL)
        result = execute_purge(conn, PURGE_CONFIRM, PROOF_EMAIL, proof_id)
        assert result["ok"] is True
        assert result["deleted"] is True
        assert result["user_rows_remaining"] == 0
        assert not _user_exists(conn, proof_id)

        decoy_id = _insert_user(conn, DECOY_EMAIL)
        reject = execute_purge(conn, "WRONG_CONFIRM", DECOY_EMAIL, decoy_id)
        assert reject["ok"] is False
        assert reject["error"] == "CONFIRM_REQUIRED"
        assert _user_exists(conn, decoy_id)
    finally:
        _delete_by_emails(conn, PROOF_EMAIL, DECOY_EMAIL)
        conn.close()