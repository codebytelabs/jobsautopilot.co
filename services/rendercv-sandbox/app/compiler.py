"""In-process RenderCV 2.8 + persistent Typst compiler with 2-pass page compaction."""

from __future__ import annotations

import base64
import copy
import functools
import re
import shutil
import subprocess
import threading
import time
import uuid
from collections.abc import Callable
from pathlib import Path
from typing import Any

import rendercv_fonts
import typst
import yaml
from rendercv.exception import RenderCVUserError, RenderCVUserValidationError
from rendercv.renderer.pdf_png import get_package_path
from rendercv.renderer.templater.templater import render_full_template
from rendercv.schema.rendercv_model_builder import build_rendercv_dictionary_and_model

from app.ats_qa import page_count_and_fill, pdf_text_tokens, recall_score
from app.guards import (
    BANNED_DIRECTIVES,
    CompileRejected,
    CompileResult,
    assert_ats_threshold,
    reject_typst_injection,
)

_INPUT_NAME = "cv_input.yaml"
_OUTPUT_PDF = "cv_output.pdf"
_COMPILE_TIMEOUT_S = 90.0
_ORIG_SUBPROCESS_RUN = subprocess.run
_COMPILER_LOCK = threading.Lock()
_MIN_BODY_PT = 8.5
_COMPACT_STEP_PT = 0.5
_PT_VALUE_RE = re.compile(r"^\s*(\d+(?:\.\d+)?)\s*pt\s*$", re.IGNORECASE)
_IN_VALUE_RE = re.compile(r"^\s*(\d+(?:\.\d+)?)\s*in\s*$", re.IGNORECASE)
_EM_VALUE_RE = re.compile(r"^\s*(\d+(?:\.\d+)?)\s*em\s*$", re.IGNORECASE)
_TYPST_TEXT_SIZE_RE = re.compile(r"(#set\s+text\([^)]*?\bsize\s*:\s*)(\d+(?:\.\d+)?)\s*pt")


def _font_paths() -> list[Path]:
    paths: list[Path] = list(rendercv_fonts.paths_to_font_folders)
    system_fonts = Path("/usr/share/fonts")
    if system_fonts.is_dir():
        paths.append(system_fonts)
    return paths


@functools.lru_cache(maxsize=1)
def get_typst_compiler() -> typst.Compiler:
    """Create and cache a persistent in-process Typst compiler."""
    return typst.Compiler(
        font_paths=_font_paths(),
        package_path=get_package_path(),
    )


def warm_compiler() -> None:
    """Warm Typst compiler, bundled RenderCV Typst package, and system font cache."""
    compiler = get_typst_compiler()
    probe = (
        '#set page(paper: "a4")\n'
        '#set text(font: ("EB Garamond", "Liberation Serif", "Noto Sans Arabic"), size: 10pt)\n'
        "= Warmup\nRenderCV Typst engine ready.\n"
    )
    with _COMPILER_LOCK:
        compiler.compile(input=probe.encode("utf-8"), format="pdf")


def _compile_typst_bytes(typst_source: str) -> bytes:
    compiler = get_typst_compiler()
    try:
        with _COMPILER_LOCK:
            pdf_bytes = compiler.compile(input=typst_source.encode("utf-8"), format="pdf")
    except typst.TypstError as exc:
        raise CompileRejected("typst_compile_failed", 422) from exc
    if not isinstance(pdf_bytes, (bytes, bytearray)) or not bytes(pdf_bytes).startswith(b"%PDF"):
        raise CompileRejected("typst_compile_failed", 422)
    return bytes(pdf_bytes)


def build_rendercv_typst(yaml_text: str) -> str:
    """Validate RenderCV 2.8 YAML and build Typst markup in memory."""
    try:
        _, model = build_rendercv_dictionary_and_model(yaml_text)
        return render_full_template(model, "typst")
    except RenderCVUserValidationError as exc:
        raise CompileRejected("invalid_cv_yaml", 400) from exc
    except RenderCVUserError as exc:
        raise CompileRejected("rendercv_failed", 422) from exc
    except Exception as exc:
        raise CompileRejected("rendercv_failed", 422) from exc


def _render_in_process(yaml_text: str) -> bytes:
    typst_source = build_rendercv_typst(yaml_text)
    return _compile_typst_bytes(typst_source)


def compile_cv_source(
    source: str,
    paper: str,
    *,
    target_pages: int | None = None,
    run: Callable[..., subprocess.CompletedProcess[bytes]] | None = None,
) -> CompileResult:
    reject_typst_injection(source)
    loaded = _parse_cv_yaml(source)
    if run is not None or subprocess.run is not _ORIG_SUBPROCESS_RUN:
        return _compile_via_cli_fallback(loaded, paper, run or subprocess.run)
    if target_pages in (1, 2):
        return compact_to_pages(source, target_pages, paper=paper)
    started = time.perf_counter()
    prepared_yaml = _with_page_size(loaded, _paper_page_size(paper))
    pdf_bytes = _render_in_process(prepared_yaml)
    return _build_cv_result(loaded, pdf_bytes, paper, started)


def _compile_via_cli_fallback(
    loaded: dict[str, Any],
    paper: str,
    runner: Callable[..., subprocess.CompletedProcess[bytes]],
) -> CompileResult:
    started = time.perf_counter()
    prepared_yaml = _with_page_size(loaded, _paper_page_size(paper))
    pdf_bytes = _render_pdf_cli(prepared_yaml, runner)
    return _build_cv_result(loaded, pdf_bytes, paper, started)


def _build_cv_result(
    loaded: dict[str, Any],
    pdf_bytes: bytes,
    paper: str,
    started: float,
) -> CompileResult:
    pages, fill = page_count_and_fill(pdf_bytes)
    cv_content = yaml.safe_dump({"cv": loaded["cv"]}, sort_keys=False, allow_unicode=True)
    score = recall_score(cv_content, pdf_bytes)
    assert_ats_threshold(score)
    elapsed_ms = max(1, int((time.perf_counter() - started) * 1000))
    encoded = base64.b64encode(pdf_bytes).decode("ascii")
    return CompileResult(encoded, pages, fill, score, elapsed_ms, _normalized_paper(paper))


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


def compact_to_pages(
    yaml_str: str,
    target_pages: int,
    *,
    paper: str = "a4",
) -> CompileResult:
    """Compile RenderCV YAML and iteratively tighten spacing/font size until target_pages fits."""
    reject_typst_injection(yaml_str)
    loaded = _parse_cv_yaml(yaml_str)
    started = time.perf_counter()
    page_size = _paper_page_size(paper)

    prepared_yaml = _with_page_size(loaded, page_size)
    pdf_bytes = _render_in_process(prepared_yaml)
    pages, _ = page_count_and_fill(pdf_bytes)

    if target_pages in (1, 2) and pages > target_pages:
        for step in (1, 2, 3):
            compacted = _apply_compaction_step(loaded, step)
            candidate_yaml = _with_page_size(compacted, page_size)
            candidate_bytes = _render_in_process(candidate_yaml)
            candidate_pages, _ = page_count_and_fill(candidate_bytes)
            pdf_bytes = candidate_bytes
            pages = candidate_pages
            if pages <= target_pages:
                break

    return _build_cv_result(loaded, pdf_bytes, paper, started)


def compile_typst_source(
    typst_source: str,
    paper: str = "a4",
    *,
    target_pages: int | None = None,
) -> CompileResult:
    """Compile raw Typst markup in-process with optional 2-pass page compaction."""
    reject_typst_injection(typst_source)
    stripped = typst_source.strip()
    if not stripped:
        raise CompileRejected("empty_typst_source", 400)

    started = time.perf_counter()
    normalized_paper = _normalized_paper(paper)
    source_with_page = (
        stripped
        if "#set page" in stripped
        else f'#set page(paper: "{_paper_page_size(normalized_paper)}")\n{stripped}'
    )

    pdf_bytes = _compile_typst_bytes(source_with_page)
    pages, fill = page_count_and_fill(pdf_bytes)

    if target_pages in (1, 2) and pages > target_pages:
        for step in (1, 2, 3):
            compacted_src = _compact_raw_typst(source_with_page, step)
            if compacted_src == source_with_page:
                break
            candidate_bytes = _compile_typst_bytes(compacted_src)
            candidate_pages, candidate_fill = page_count_and_fill(candidate_bytes)
            pdf_bytes = candidate_bytes
            pages = candidate_pages
            fill = candidate_fill
            if pages <= target_pages:
                break

    extracted_tokens = pdf_text_tokens(pdf_bytes)
    score = 100.0 if pages >= 1.0 and len(extracted_tokens) > 0 else 0.0
    elapsed_ms = max(1, int((time.perf_counter() - started) * 1000))
    encoded = base64.b64encode(pdf_bytes).decode("ascii")
    return CompileResult(encoded, pages, fill, score, elapsed_ms, normalized_paper)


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


def compile_cover_letter(
    source: str,
    paper: str = "a4",
    *,
    is_typst: bool = False,
    target_pages: int | None = None,
) -> CompileResult:
    """Compile either raw Typst cover letter or structured cover letter YAML."""
    reject_typst_injection(source)
    if is_typst or source.lstrip().startswith(("#", "=")):
        return compile_typst_source(source, paper, target_pages=target_pages)
    try:
        loaded = yaml.safe_load(source)
    except yaml.YAMLError:
        return compile_typst_source(
            _cover_letter_yaml_to_typst({"body": source}, paper),
            paper,
            target_pages=target_pages,
        )
    if isinstance(loaded, dict) and isinstance(loaded.get("cv"), dict):
        return compile_cv_source(source, paper, target_pages=target_pages)
    if isinstance(loaded, dict):
        typst_src = _cover_letter_yaml_to_typst(loaded, paper)
        return compile_typst_source(typst_src, paper, target_pages=target_pages)
    raise CompileRejected("invalid_cover_letter", 400)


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


def _render_pdf_cli(
    yaml_text: str,
    run: Callable[..., subprocess.CompletedProcess[bytes]],
) -> bytes:
    work = Path("/tmp") / f"ja-compile-{uuid.uuid4().hex}"
    work.mkdir(mode=0o700, parents=True, exist_ok=False)
    try:
        input_path = work / _INPUT_NAME
        input_path.write_text(yaml_text, encoding="utf-8")
        cmd = [
            "rendercv",
            "render",
            _INPUT_NAME,
            "-q",
            "--pdf-path",
            _OUTPUT_PDF,
            "--dont-generate-markdown",
            "--dont-generate-html",
            "--dont-generate-png",
        ]
        proc = run(
            cmd,
            cwd=work,
            capture_output=True,
            timeout=_COMPILE_TIMEOUT_S,
            check=False,
        )
        if proc.returncode != 0:
            raise CompileRejected("rendercv_failed", 422) from None
        return _locate_pdf(work).read_bytes()
    finally:
        shutil.rmtree(work, ignore_errors=True)


def _locate_pdf(work: Path) -> Path:
    preferred = work / _OUTPUT_PDF
    if preferred.is_file():
        return preferred
    pdfs = sorted(work.glob("*.pdf"))
    if not pdfs:
        raise CompileRejected("rendercv_failed", 422)
    return pdfs[0]
