"""Offline tests for internal JWT verification and RLS set_config shape."""

from __future__ import annotations

import asyncio
import base64
import hashlib
import hmac
import json
import time

import pytest
from fastapi import HTTPException
from starlette.requests import Request

from app.core.auth import get_current_user, tenant_rls_statement, verify_internal_jwt
from app.core.auth_jwt import JwtVerificationError

SECRET = "test-internal-jwt-secret-32chars!"
USER_ID = "11111111-1111-4111-8111-111111111111"
REQUEST_ID = "req-ja-003"
NOW = 1_700_000_000


def test_valid_jwt_yields_user_and_set_config(monkeypatch: pytest.MonkeyPatch) -> None:
    """A valid bearer token exposes the user id and the RLS statement."""
    monkeypatch.setenv("INTERNAL_JWT_SIGNING_SECRET", SECRET)
    issued_at = int(time.time())
    token = _sign(SECRET, issued_at, issued_at + 900, aud="jobsautopilot-engine")

    async def _read() -> None:
        claims = await get_current_user(_request(token))
        statement, user_id = tenant_rls_statement(claims.user_id)
        assert claims.user_id == USER_ID
        assert claims.request_id == REQUEST_ID
        assert user_id == USER_ID
        assert statement == "SELECT set_config('app.user_id', %s, true)"

    asyncio.run(_read())


def test_bad_signature_wrong_aud_and_expired_are_rejected() -> None:
    """Signature, audience, and expiry failures do not return claims."""
    valid = _sign(SECRET, NOW, NOW + 900, aud="jobsautopilot-engine")
    flipped = _flip_signature_prefix(valid)
    with pytest.raises(JwtVerificationError) as bad_sig:
        verify_internal_jwt(flipped, SECRET, now=NOW)
    assert bad_sig.value.code == "bad_signature"

    wrong_aud = _sign(SECRET, NOW, NOW + 900, aud="other-audience")
    with pytest.raises(JwtVerificationError) as aud_error:
        verify_internal_jwt(wrong_aud, SECRET, now=NOW)
    assert aud_error.value.code == "wrong_aud"

    expired = _sign(SECRET, NOW - 1000, NOW - 10, aud="jobsautopilot-engine")
    with pytest.raises(JwtVerificationError) as expired_error:
        verify_internal_jwt(expired, SECRET, now=NOW)
    assert expired_error.value.code == "expired"


def test_get_current_user_rejects_bad_signature(monkeypatch: pytest.MonkeyPatch) -> None:
    """The FastAPI dependency maps a bad signature to HTTP 401."""
    monkeypatch.setenv("INTERNAL_JWT_SIGNING_SECRET", SECRET)
    issued_at = int(time.time())
    token = _sign(SECRET, issued_at, issued_at + 900, aud="jobsautopilot-engine")
    damaged = _flip_signature_prefix(token)

    async def _read() -> None:
        with pytest.raises(HTTPException) as caught:
            await get_current_user(_request(damaged))
        assert caught.value.status_code == 401

    asyncio.run(_read())


def _request(token: str) -> Request:
    scope = {
        "type": "http",
        "asgi": {"version": "3.0"},
        "http_version": "1.1",
        "method": "GET",
        "scheme": "http",
        "path": "/internal",
        "raw_path": b"/internal",
        "query_string": b"",
        "headers": [(b"authorization", f"Bearer {token}".encode())],
        "client": ("127.0.0.1", 1234),
        "server": ("test", 80),
    }
    return Request(scope)


def _sign(secret: str, iat: int, exp: int, *, aud: str) -> str:
    header = _b64(b'{"alg":"HS256","typ":"JWT"}')
    body = {
        "iss": "jobsautopilot-web",
        "aud": aud,
        "sub": USER_ID,
        "rid": REQUEST_ID,
        "iat": iat,
        "exp": exp,
        "jti": "jti-ja-003",
    }
    payload = _b64(json.dumps(body, separators=(",", ":")).encode())
    digest = hmac.new(secret.encode(), f"{header}.{payload}".encode(), hashlib.sha256).digest()
    return f"{header}.{payload}.{_b64(digest)}"


def _b64(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).decode("ascii").rstrip("=")


def _flip_signature_prefix(token: str) -> str:
    header, payload, signature = token.split(".")
    flipped = ("B" if signature[0] != "B" else "C") + signature[1:]
    return f"{header}.{payload}.{flipped}"
