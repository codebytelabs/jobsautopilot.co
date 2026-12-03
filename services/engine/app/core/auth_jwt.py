"""HS256 verification for JobsAutopilot internal engine tokens."""

from __future__ import annotations

import base64
import binascii
import hashlib
import hmac
import json
import re
import time
from dataclasses import dataclass

ISS = "jobsautopilot-web"
AUD = "jobsautopilot-engine"
ACCESS_TTL_SECONDS = 15 * 60
_UUID = re.compile(
    r"^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$",
    re.IGNORECASE,
)


class JwtVerificationError(Exception):
    """Raised when an internal engine JWT fails verification."""

    def __init__(self, code: str) -> None:
        super().__init__(code)
        self.code = code


@dataclass(frozen=True, slots=True)
class InternalClaims:
    """Verified internal JWT subject and request id."""

    user_id: str
    request_id: str


def verify_internal_jwt(token: str, secret: str, now: int | None = None) -> InternalClaims:
    """Verify an HS256 token minted by the web BFF."""
    header_b64, payload_b64, signature_b64 = _split_token(token)
    _require_hs256(header_b64)
    _require_signature(header_b64, payload_b64, signature_b64, secret)
    checked_at = int(time.time()) if now is None else now
    return _validate_claims(_decode_object(payload_b64), checked_at)


def _split_token(token: str) -> tuple[str, str, str]:
    parts = token.split(".")
    if len(parts) != 3 or any(part == "" for part in parts):
        raise JwtVerificationError("malformed")
    return parts[0], parts[1], parts[2]


def _require_hs256(header_b64: str) -> None:
    header = _decode_object(header_b64)
    if header.get("alg") != "HS256" or header.get("typ") != "JWT":
        raise JwtVerificationError("bad_signature")


def _require_signature(header_b64: str, payload_b64: str, signature_b64: str, secret: str) -> None:
    if not secret:
        raise JwtVerificationError("bad_signature")
    signed = f"{header_b64}.{payload_b64}".encode()
    expected = hmac.new(secret.encode("utf-8"), signed, hashlib.sha256).digest()
    try:
        actual = _b64decode(signature_b64)
    except JwtVerificationError:
        raise JwtVerificationError("bad_signature") from None
    if len(actual) != len(expected) or not hmac.compare_digest(expected, actual):
        raise JwtVerificationError("bad_signature")


def _validate_claims(payload: dict[str, object], now: int) -> InternalClaims:
    if payload.get("iss") != ISS:
        raise JwtVerificationError("malformed")
    aud = payload.get("aud")
    if not isinstance(aud, str) or aud != AUD:
        raise JwtVerificationError("wrong_aud")
    user_id = _require_uuid(payload.get("sub"))
    request_id = _require_text(payload.get("rid"), "malformed")
    _require_text(payload.get("jti"), "malformed")
    iat = _require_int(payload.get("iat"))
    exp = _require_int(payload.get("exp"))
    if exp <= now:
        raise JwtVerificationError("expired")
    if exp - iat <= 0 or exp - iat > ACCESS_TTL_SECONDS:
        raise JwtVerificationError("malformed")
    return InternalClaims(user_id=user_id, request_id=request_id)


def _require_uuid(value: object) -> str:
    text = _require_text(value, "malformed")
    if _UUID.fullmatch(text) is None:
        raise JwtVerificationError("malformed")
    return text


def _require_text(value: object, code: str) -> str:
    if not isinstance(value, str) or not value:
        raise JwtVerificationError(code)
    return value


def _require_int(value: object) -> int:
    if isinstance(value, bool) or not isinstance(value, int):
        raise JwtVerificationError("malformed")
    return value


def _decode_object(segment: str) -> dict[str, object]:
    try:
        raw = _b64decode(segment).decode("utf-8")
    except UnicodeError as exc:
        raise JwtVerificationError("malformed") from exc
    parsed = _json_object(raw)
    if not isinstance(parsed, dict):
        raise JwtVerificationError("malformed")
    result: dict[str, object] = {}
    for key, value in parsed.items():
        if not isinstance(key, str):
            raise JwtVerificationError("malformed")
        result[key] = value
    return result


def _json_object(raw: str) -> object:
    return _as_object(json.loads(raw))


def _as_object(value: object) -> object:
    return value


def _b64decode(segment: str) -> bytes:
    padding = "=" * (-len(segment) % 4)
    try:
        return base64.urlsafe_b64decode(segment + padding)
    except (ValueError, binascii.Error) as exc:
        raise JwtVerificationError("malformed") from exc
