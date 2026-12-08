"""Offline RenderCV 2.8 CLI compile under /tmp with typst cache on the image."""

from __future__ import annotations

import base64
import shutil
import subprocess
import time
import uuid
from collections.abc import Callable
from pathlib import Path
from typing import Any

import yaml

from app.ats_qa import page_count_and_fill, recall_score
from app.guards import BANNED_DIRECTIVES, CompileRejected, CompileResult, reject_typst_injection

_INPUT_NAME = "cv_input.yaml"
_OUTPUT_PDF = "cv_output.pdf"
_COMPILE_TIMEOUT_S = 90.0


def compile_cv_source(
    source: str,
    paper: str,
    *,
    run: Callable[..., subprocess.CompletedProcess[bytes]] | None = None,
) -> CompileResult:
    reject_typst_injection(source)
    loaded = _parse_cv_yaml(source)
    started = time.perf_counter()
    runner = run if run is not None else subprocess.run
    prepared_yaml = _with_page_size(loaded, _paper_page_size(paper))
    pdf_bytes = _render_pdf(prepared_yaml, runner)
    pages, fill = page_count_and_fill(pdf_bytes)
    cv_content = yaml.safe_dump({"cv": loaded["cv"]}, sort_keys=False, allow_unicode=True)
    score = recall_score(cv_content, pdf_bytes)
    elapsed_ms = max(1, int((time.perf_counter() - started) * 1000))
    encoded = base64.b64encode(pdf_bytes).decode("ascii")
    return CompileResult(encoded, pages, fill, score, elapsed_ms, _normalized_paper(paper))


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
    return loaded


def _normalized_paper(paper: str) -> str:
    return "letter" if paper.strip().lower() == "letter" else "a4"


def _paper_page_size(paper: str) -> str:
    return "us-letter" if _normalized_paper(paper) == "letter" else "a4"


def _with_page_size(loaded: dict[str, Any], page_size: str) -> str:
    merged = dict(loaded)
    raw_design = merged.get("design")
    design = dict(raw_design) if isinstance(raw_design, dict) else {}
    raw_page = design.get("page")
    page = dict(raw_page) if isinstance(raw_page, dict) else {}
    page["size"] = page_size
    design["page"] = page
    merged["design"] = design
    return yaml.safe_dump(merged, sort_keys=False, allow_unicode=True)


def _render_pdf(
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
