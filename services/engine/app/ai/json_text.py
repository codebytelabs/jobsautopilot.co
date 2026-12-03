"""Parse model text. One repair prompt is built here, not from the versioned files."""

from __future__ import annotations

import json
from typing import cast


def try_parse_model_json(text: str) -> tuple[bool, object]:
    ok, value = _loads(text.strip())
    if ok:
        return True, value
    return _loads(_embedded_object(text))


def build_repair_prompt(invalid: str) -> str:
    return f"Return only one JSON value. Repair this output:\n{invalid}"


def _embedded_object(text: str) -> str:
    start = text.find("{")
    end = text.rfind("}")
    if start < 0 or end <= start:
        return ""
    return text[start : end + 1]


def _loads(text: str) -> tuple[bool, object]:
    if text == "":
        return False, None
    try:
        return True, cast(object, json.loads(text))
    except json.JSONDecodeError:
        return False, None
