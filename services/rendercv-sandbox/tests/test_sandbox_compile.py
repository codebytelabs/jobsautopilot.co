"""Sandbox guards without Docker or a network."""

from __future__ import annotations

import shutil
import subprocess
from pathlib import Path

import pytest
from app.compiler import compile_cv_source
from app.guards import (
    CompileRejected,
    CompileResult,
    compact_to_pages,
    compile_resume,
    paper_for_pack,
)

_FIXTURE_PDF = Path(__file__).resolve().parent / "fixtures" / "ada_cv.pdf"
_ADA_YAML = """\
cv:
  name: Ada Lovelace
  sections:
    summary:
      - Ada Lovelace mathematician engineer
"""


def _ok(source: str, paper: str) -> CompileResult:
    return CompileResult("cGRm", 2, 0.4, 97.0, 12, paper)


def test_read_injection_is_rejected() -> None:
    with pytest.raises(CompileRejected) as caught:
        compile_resume('#read("/etc/passwd")', "us", _ok)
    assert caught.value.status == 400
    assert caught.value.code == "typst_injection"


def test_score_below_95_is_rejected() -> None:
    def low(_source: str, paper: str) -> CompileResult:
        return CompileResult("cGRm", 1, 1, 94.9, 10, paper)

    with pytest.raises(CompileRejected) as caught:
        compile_resume("name: Ada", "uk", low)
    assert caught.value.code == "ATS_PARSE_BELOW_THRESHOLD"


def test_sparse_overflow_compacts_to_two_pages() -> None:
    assert compact_to_pages(2.1, 0.10, 2) == 2
    assert paper_for_pack("us") == "letter"
    assert paper_for_pack("sg_apac") == "a4"


def test_server_source_has_no_pdf_byte_stub() -> None:
    server_path = Path(__file__).resolve().parents[1] / "app" / "server.py"
    assert "source.encode" not in server_path.read_text(encoding="utf-8")


def test_compiler_invokes_rendercv_cli(monkeypatch: pytest.MonkeyPatch) -> None:
    captured: list[list[str]] = []

    def fake_run(cmd, **kwargs):
        captured.append(list(cmd))
        work = Path(kwargs["cwd"])
        shutil.copy(_FIXTURE_PDF, work / "Ada_Lovelace_CV.pdf")
        return subprocess.CompletedProcess(cmd, 0, b"", b"")

    monkeypatch.setattr("app.compiler.subprocess.run", fake_run)
    result = compile_cv_source(_ADA_YAML, "letter")
    assert captured and captured[0][0] == "rendercv"
    assert result.page_count >= 1.0
    assert result.ats_parse_score >= 95.0