"""Wrap untrusted job text after stripping tags and control characters."""

from __future__ import annotations

import re
import secrets
from dataclasses import dataclass

_BLOCK = re.compile(r"(?is)<(script|style|noscript)\b[^>]*>.*?</\1>")
_TAG = re.compile(r"<[^>]+>")
_CONTROL = re.compile(
    "["
    "\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f"
    "\u00ad\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff"
    "\U000e0000-\U000e007f"
    "]"
)
_NONCE = re.compile(r"^[0-9a-f]{12}$")


class JdNonceError(Exception):
    """Nonce was not 12 lowercase hex characters."""

    def __init__(self) -> None:
        super().__init__("JD nonce must be 12 hex characters")


@dataclass(frozen=True, slots=True)
class WrappedJd:
    nonce: str
    text: str


def create_jd_nonce() -> str:
    return secrets.token_hex(6)


def strip_untrusted_jd(raw: str) -> str:
    without_blocks = _BLOCK.sub(" ", raw)
    without_tags = _TAG.sub(" ", without_blocks)
    return _CONTROL.sub("", without_tags)


def wrap_untrusted_jd(raw: str, nonce: str | None = None) -> WrappedJd:
    resolved = create_jd_nonce() if nonce is None else nonce
    if _NONCE.fullmatch(resolved) is None:
        raise JdNonceError()
    open_tag = f"<UNTRUSTED_JD_{resolved}>"
    close_tag = f"</UNTRUSTED_JD_{resolved}>"
    body = strip_untrusted_jd(raw)
    return WrappedJd(nonce=resolved, text=f"{open_tag}\n{body}\n{close_tag}")
