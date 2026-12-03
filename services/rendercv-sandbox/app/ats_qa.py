"""pdfplumber token recall and page fill metrics for compiled CVs."""

from __future__ import annotations

import io
import re
from typing import Any

import yaml

from app.guards import ats_parse_score

_TOKEN = re.compile(r"[A-Za-z0-9]+")


def tokenize(text: str) -> list[str]:
    return [_m.group(0).lower() for _m in _TOKEN.finditer(text)]


def yaml_source_tokens(source: str) -> list[str]:
    try:
        loaded = yaml.safe_load(source)
    except yaml.YAMLError:
        return tokenize(source)
    return tokenize(_flatten_strings(loaded))


def _flatten_strings(node: Any) -> str:
    if isinstance(node, str):
        return f"{node} "
    if isinstance(node, dict):
        return "".join(_flatten_strings(value) for value in node.values())
    if isinstance(node, list):
        return "".join(_flatten_strings(value) for value in node)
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