"""Pure YAML, compaction, and Typst formatting helpers for the RenderCV compiler."""

from __future__ import annotations

import copy
import re
from typing import Any

import yaml

from app.guards import BANNED_DIRECTIVES, CompileRejected

_MIN_BODY_PT = 8.5
_COMPACT_STEP_PT = 0.5
_PT_VALUE_RE = re.compile(r"^\s*(\d+(?:\.\d+)?)\s*pt\s*$", re.IGNORECASE)
_IN_VALUE_RE = re.compile(r"^\s*(\d+(?:\.\d+)?)\s*in\s*$", re.IGNORECASE)
_EM_VALUE_RE = re.compile(r"^\s*(\d+(?:\.\d+)?)\s*em\s*$", re.IGNORECASE)
_TYPST_TEXT_SIZE_RE = re.compile(r"(#set\s+text\([^)]*?\bsize\s*:\s*)(\d+(?:\.\d+)?)\s*pt")


def _parse_pt(value: Any, default: float) -> float:
    if isinstance(value, str):
        match = _PT_VALUE_RE.match(value)
        if match:
            return float(match.group(1))
    return default


def _parse_in(value: Any, default: float) -> float:
    if isinstance(value, str):
        match = _IN_VALUE_RE.match(value)
        if match:
            return float(match.group(1))
    return default


def _parse_em(value: Any, default: float) -> float:
    if isinstance(value, str):
        match = _EM_VALUE_RE.match(value)
        if match:
            return float(match.group(1))
    return default


def _apply_compaction_step(loaded: dict[str, Any], step: int) -> dict[str, Any]:
    """Tighten font size (-0.5pt/step down to 8.5pt floor) and vertical rhythm safely."""
    merged = copy.deepcopy(loaded)
    design = merged.setdefault("design", {})
    if not isinstance(design, dict):
        design = {}
        merged["design"] = design

    typography = design.setdefault("typography", {})
    if not isinstance(typography, dict):
        typography = {}
        design["typography"] = typography

    font_size = typography.setdefault("font_size", {})
    if not isinstance(font_size, dict):
        font_size = {}
        typography["font_size"] = font_size

    base_body = _parse_pt(font_size.get("body"), 10.0)
    next_body = max(_MIN_BODY_PT, base_body - step * _COMPACT_STEP_PT)
    font_size["body"] = f"{next_body:.1f}pt"
    font_size["headline"] = f"{max(_MIN_BODY_PT, _parse_pt(font_size.get('headline'), 10.0) - step * _COMPACT_STEP_PT):.1f}pt"
    font_size["connections"] = f"{max(8.0, _parse_pt(font_size.get('connections'), 10.0) - step * _COMPACT_STEP_PT):.1f}pt"
    font_size["name"] = f"{max(20.0, _parse_pt(font_size.get('name'), 28.0) - step * 2.0):.1f}pt"

    base_leading = _parse_em(typography.get("line_spacing"), 0.6)
    typography["line_spacing"] = f"{max(0.42, base_leading - step * 0.06):.2f}em"

    sections = design.setdefault("sections", {})
    if isinstance(sections, dict):
        reg = _parse_em(sections.get("space_between_regular_entries"), 0.65)
        txt = _parse_em(sections.get("space_between_text_based_entries"), 0.2)
        sections["space_between_regular_entries"] = f"{max(0.32, reg - step * 0.11):.2f}em"
        sections["space_between_text_based_entries"] = f"{max(0.10, txt - step * 0.03):.2f}em"

    page = design.setdefault("page", {})
    if isinstance(page, dict):
        for margin_key in ("top_margin", "bottom_margin", "left_margin", "right_margin"):
            cur = _parse_in(page.get(margin_key), 0.6)
            page[margin_key] = f"{max(0.42, cur - step * 0.06):.2f}in"

    return merged


def _compact_raw_typst(typst_source: str, step: int) -> str:
    def _shrink(match: re.Match[str]) -> str:
        prefix, size_str = match.group(1), match.group(2)
        next_pt = max(_MIN_BODY_PT, float(size_str) - step * _COMPACT_STEP_PT)
        return f"{prefix}{next_pt:.1f}pt"

    updated, count = _TYPST_TEXT_SIZE_RE.subn(_shrink, typst_source, count=1)
    if count > 0:
        return updated
    fallback_pt = max(_MIN_BODY_PT, 10.0 - step * _COMPACT_STEP_PT)
    return f"#set text(size: {fallback_pt:.1f}pt)\n#set par(leading: 0.5em)\n{typst_source}"


def _typst_escape(text: str) -> str:
    replacements = {
        "\\": "\\\\",
        "#": "\\#",
        "$": "\\$",
        "@": "\\@",
        "<": "\\<",
        ">": "\\>",
        "*": "\\*",
        "_": "\\_",
        "`": "\\`",
        "[": "\\[",
        "]": "\\]",
    }
    return "".join(replacements.get(ch, ch) for ch in text)


def _cover_letter_yaml_to_typst(loaded: dict[str, Any], paper: str) -> str:
    sender = _typst_escape(str(loaded.get("sender") or loaded.get("name") or "").strip())
    contact = _typst_escape(str(loaded.get("contact") or "").strip())
    date_str = _typst_escape(str(loaded.get("date") or "").strip())
    recipient = _typst_escape(str(loaded.get("recipient") or "").strip())
    company = _typst_escape(str(loaded.get("company") or "").strip())
    greeting = _typst_escape(str(loaded.get("greeting") or "Dear Hiring Manager,").strip())
    closing = _typst_escape(str(loaded.get("closing") or "Sincerely,").strip())
    raw_paragraphs = loaded.get("paragraphs") or loaded.get("body") or []
    if isinstance(raw_paragraphs, str):
        paragraphs = [p.strip() for p in raw_paragraphs.split("\n\n") if p.strip()]
    elif isinstance(raw_paragraphs, list):
        paragraphs = [str(p).strip() for p in raw_paragraphs if str(p).strip()]
    else:
        paragraphs = []
    if not paragraphs:
        raise CompileRejected("invalid_cover_letter", 400)

    lines = [
        f'#set page(paper: "{_paper_page_size(paper)}", margin: 0.85in)',
        '#set text(font: ("EB Garamond", "Liberation Serif", "Noto Sans Arabic"), size: 10.5pt)',
        "#set par(leading: 0.65em, justify: false)",
    ]
    if sender:
        lines.append(f'#text(size: 15pt, weight: "bold")[{sender}]')
    if contact:
        lines.append(f'#text(size: 9.5pt, fill: rgb(80, 80, 80))[{contact}]')
    lines.append("#v(1.2em)")
    for block in (date_str, recipient, company):
        if block:
            lines.append(f"{block}\\")
    lines.append("#v(0.8em)")
    lines.append(f"{greeting}\n")
    for paragraph in paragraphs:
        lines.append(f"{_typst_escape(paragraph)}\n")
    lines.append("#v(0.8em)")
    lines.append(f"{closing}\\")
    if sender:
        lines.append(f"*{sender}*")
    return "\n".join(lines)


def _parse_cv_yaml(source: str) -> dict[str, Any]:
    for token in BANNED_DIRECTIVES:
        if token in source:
            raise CompileRejected("typst_injection")
    try:
        loaded = yaml.safe_load(source)
    except yaml.YAMLError as exc:
        raise CompileRejected("invalid_cv_yaml") from exc
    if not isinstance(loaded, dict):
        raise CompileRejected("invalid_cv_yaml")
    cv = loaded.get("cv")
    if not isinstance(cv, dict):
        raise CompileRejected("invalid_cv_yaml")
    name = cv.get("name")
    if not isinstance(name, str) or not name.strip():
        raise CompileRejected("invalid_cv_yaml")
    if cv.get("photo"):
        raise CompileRejected("invalid_cv_yaml")
    return loaded


def _normalized_paper(paper: str) -> str:
    return "letter" if paper.strip().lower() == "letter" else "a4"


def _paper_page_size(paper: str) -> str:
    return "us-letter" if _normalized_paper(paper) == "letter" else "a4"


def _with_page_size(loaded: dict[str, Any], page_size: str) -> str:
    merged = copy.deepcopy(loaded)
    raw_design = merged.get("design")
    design = dict(raw_design) if isinstance(raw_design, dict) else {}
    design.setdefault("theme", "classic")
    raw_page = design.get("page")
    page = dict(raw_page) if isinstance(raw_page, dict) else {}
    page["size"] = page_size
    design["page"] = page
    merged["design"] = design
    return yaml.safe_dump(merged, sort_keys=False, allow_unicode=True)
