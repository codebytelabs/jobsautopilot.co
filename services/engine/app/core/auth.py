"""FastAPI dependency for web-minted internal engine JWTs."""

from __future__ import annotations

import os

from fastapi import HTTPException, Request

from app.core.auth_jwt import InternalClaims, JwtVerificationError, verify_internal_jwt

RLS_SET_USER_SQL = "SELECT set_config('app.user_id', %s, true)"

__all__ = [
    "InternalClaims",
    "JwtVerificationError",
    "get_current_user",
    "tenant_rls_statement",
    "verify_internal_jwt",
]


def tenant_rls_statement(user_id: str) -> tuple[str, str]:
    """Return the transaction-local RLS statement and the user id to bind."""
    return (RLS_SET_USER_SQL, user_id)


async def get_current_user(request: Request) -> InternalClaims:
    """Validate Authorization Bearer and return the internal JWT claims."""
    token = _bearer_token(request.headers.get("authorization"))
    secret = os.environ.get("INTERNAL_JWT_SIGNING_SECRET", "")
    if token is None or not secret:
        raise HTTPException(status_code=401, detail="Unauthorized")
    try:
        return verify_internal_jwt(token, secret)
    except JwtVerificationError:
        raise HTTPException(status_code=401, detail="Unauthorized") from None


def _bearer_token(header: str | None) -> str | None:
    if header is None or not header.startswith("Bearer "):
        return None
    token = header.removeprefix("Bearer ").strip()
    return token or None
