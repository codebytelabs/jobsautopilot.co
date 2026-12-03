"""Small JSON and HTML coercions for ATS payload parsers."""

from __future__ import annotations

import html
import json
import re
from datetime import UTC, datetime

_TAG_RE = re.compile(r"<[^>]+>")
_SPACE_RE = re.compile(r"\s+")
_MS_THRESHOLD = 10_000_000_000


def json_value(payload: bytes) -> object:
    """Decode a JSON payload as an untyped value."""
    data: object = json.loads(payload)
    return data


def as_object(value: object) -> dict[str, object] | None:
    """Return a string-keyed object, or None when value is not an object."""
    if isinstance(value, dict):
        return {str(key): item for key, item in value.items()}
    return None


def as_list(value: object) -> list[object] | None:
    """Return a list, or None when value is not a list."""
    if isinstance(value, list):
        return list(value)
    return None


def text_field(value: object) -> str | None:
    """Return a stripped string, or None when value is blank or not text."""
    if not isinstance(value, str):
        return None
    stripped = value.strip()
    return stripped or None


def id_str(value: object) -> str | None:
    """Normalize an integer or string identifier."""
    if isinstance(value, bool) or value is None:
        return None
    if isinstance(value, int):
        return str(value)
    return text_field(value)


def html_to_text(value: str) -> str:
    """Strip tags and collapse whitespace. Entities are decoded first."""
    unescaped = html.unescape(value)
    stripped = _TAG_RE.sub(" ", unescaped)
    return _SPACE_RE.sub(" ", stripped).strip()


def parse_updated_at(value: object) -> datetime | None:
    """Parse an ISO string or unix seconds/milliseconds into UTC."""
    if isinstance(value, bool) or value is None:
        return None
    if isinstance(value, (int, float)):
        seconds = float(value) / 1000 if value > _MS_THRESHOLD else float(value)
        return datetime.fromtimestamp(seconds, tz=UTC)
    raw = text_field(value)
    if raw is None:
        return None
    cleaned = raw.replace("Z", "+00:00").replace(" UTC", "+00:00")
    try:
        parsed = datetime.fromisoformat(cleaned)
    except ValueError:
        return None
    if parsed.tzinfo is None:
        return parsed.replace(tzinfo=UTC)
    return parsed
