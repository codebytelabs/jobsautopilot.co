"""pdfplumber token recall and page fill metrics for compiled CVs."""

from __future__ import annotations

import io
import re
from typing import Any

import yaml

from app.guards import ats_parse_score

_TOKEN = re.compile(r"[A-Za-z0-9]+")
_MD_LINK = re.compile(r"\[([^\]]+)\]\([^)]+\)")
_TYPST_LINK = re.compile(r"#link\([^)]*\)\[([^\]]+)\]")
_URL_SCHEME = re.compile(r"\b(?:https?://|mailto:|tel:)", re.IGNORECASE)
_WWW_PREFIX = re.compile(r"\bwww\.", re.IGNORECASE)
_PHONE_CC_PREFIX = re.compile(r"^\s*\+\d{1,3}[\s.-]*")
_NON_RENDERED_KEYS = frozenset({"photo", "fontawesome_icon"})


def _strip_formatting_noise(text: str) -> str:
    cleaned = _TYPST_LINK.sub(r"\1", text)
    cleaned = _MD_LINK.sub(r"\1", cleaned)
    cleaned = _URL_SCHEME.sub("", cleaned)
    cleaned = _WWW_PREFIX.sub("", cleaned)
    cleaned = cleaned.replace("*", " ").replace("_", " ").replace("`", " ")
    return cleaned


def _normalize_phone_text(phone: str) -> str:
    stripped = _PHONE_CC_PREFIX.sub("", phone.strip())
    digits = [m.group(0) for m in re.finditer(r"\d+", stripped) if len(m.group(0)) >= 3]
    return " ".join(digits)


def tokenize(text: str) -> list[str]:
    cleaned = _strip_formatting_noise(text)
    return [_m.group(0).lower() for _m in _TOKEN.finditer(cleaned)]


def yaml_source_tokens(source: str) -> list[str]:
    try:
        loaded = yaml.safe_load(source)
    except yaml.YAMLError:
        return tokenize(source)
    if isinstance(loaded, dict) and isinstance(loaded.get("cv"), dict):
        loaded = loaded["cv"]
    return tokenize(_flatten_strings(loaded))


def _flatten_strings(node: Any, parent_key: str = "") -> str:
    if isinstance(node, str):
        if parent_key == "phone":
            return f"{_normalize_phone_text(node)} "
        return f"{node} "
    if isinstance(node, dict):
        chunks: list[str] = []
        for key, value in node.items():
            key_str = str(key)
            if key_str in _NON_RENDERED_KEYS:
                continue
            if parent_key == "social_networks" and key_str == "network":
                continue
            chunks.append(_flatten_strings(value, key_str))
        return "".join(chunks)
    if isinstance(node, list):
        return "".join(_flatten_strings(value, parent_key) for value in node)
    return ""


def pdf_text_tokens(pdf_bytes: bytes) -> list[str]:
    import pdfplumber

    chunks: list[str] = []
    with pdfplumber.open(io.BytesIO(pdf_bytes)) as pdf:
        for page in pdf.pages:
            chunks.append(page.extract_text() or "")
    return tokenize("\n".join(chunks))


def recall_score(source: str, pdf_bytes: bytes) -> float:
    return ats_parse_score(yaml_source_tokens(source), pdf_text_tokens(pdf_bytes))


def recall_ratio(source: str, pdf_bytes: bytes) -> float:
    return recall_score(source, pdf_bytes) / 100.0


def page_count_and_fill(pdf_bytes: bytes) -> tuple[float, float]:
    import pdfplumber

    with pdfplumber.open(io.BytesIO(pdf_bytes)) as pdf:
        pages = pdf.pages
        if not pages:
            return 0.0, 0.0
        lengths = [len((p.extract_text() or "").strip()) for p in pages]
        peak = max(lengths) or 1
        last_ratio = min(1.0, lengths[-1] / peak)
        return float(len(pages)), last_ratio
