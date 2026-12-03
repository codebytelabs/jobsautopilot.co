"""Recall and layout checks for the synthetic resume set."""

from __future__ import annotations

import json
import re
from collections.abc import Callable
from pathlib import Path

from app.parsers.models import EducationEntry, ParseOutcome, ParserEngine, WorkEntry
from app.parsers.router import parse_resume_path

FIXTURES = Path(__file__).resolve().parents[3] / "fixtures" / "resumes"
_LEVEL = re.compile(r"\b[ABC][12]\b")
_Values = Callable[[object], dict[str, str]]


def sidecar_docling(path: Path) -> str:
    sidecar = FIXTURES / f"{path.name}.docling.txt"
    if not sidecar.is_file():
        raise AssertionError(f"unexpected docling call for {path.name}")
    return sidecar.read_text(encoding="utf-8")


def walk_fixtures() -> tuple[float, float, list[str]]:
    hit = total = 0
    problems: list[str] = []
    fast_max_ms = 0.0
    for resume, expected in load_cases():
        outcome = parse_resume_path(resume, docling_extract=sidecar_docling)
        gained, counted, misses = score_case(expected, outcome)
        hit += gained
        total += counted
        problems.extend(f"{resume.name}: {miss}" for miss in misses)
        problems.extend(check_case(resume.name, expected, outcome))
        if outcome.parser_tier == "fast":
            fast_max_ms = max(fast_max_ms, outcome.elapsed_ms)
    pct = 100.0 * hit / total if total else 0.0
    return pct, fast_max_ms, problems


def load_cases() -> list[tuple[Path, dict[str, object]]]:
    cases: list[tuple[Path, dict[str, object]]] = []
    for path in sorted(FIXTURES.glob("*.expected.json")):
        payload = json.loads(path.read_text(encoding="utf-8"))
        assert isinstance(payload, dict)
        cases.append((FIXTURES / str(payload["filename"]), payload))
    return cases


def score_case(expected: dict[str, object], outcome: ParseOutcome) -> tuple[int, int, list[str]]:
    work = score_work(_rows(expected.get("experience")), outcome.parsed.work)
    education = score_education(_rows(expected.get("education")), outcome.parsed.education)
    return work[0] + education[0], work[1] + education[1], [*work[2], *education[2]]


def score_work(
    expected: list[dict[str, str]], parsed: list[WorkEntry]
) -> tuple[int, int, list[str]]:
    fields = ("employer", "title", "dates")
    return _score(expected, list(parsed), fields, _work_values)


def score_education(
    expected: list[dict[str, str]], parsed: list[EducationEntry]
) -> tuple[int, int, list[str]]:
    fields = ("institution", "degree", "dates")
    return _score(expected, parsed, fields, _edu_values)


def check_case(name: str, expected: dict[str, object], outcome: ParseOutcome) -> list[str]:
    problems = check_tier(name, str(expected.get("layout")), str(expected.get("filename")), outcome)
    problems.extend(check_quarantine(name, outcome))
    problems.extend(check_nodes(name, outcome))
    problems.extend(check_locale(name, str(expected.get("country_pack")), outcome))
    return problems


def check_tier(name: str, layout: str, filename: str, outcome: ParseOutcome) -> list[str]:
    if layout == "scanned":
        ok = outcome.parser_tier == "docling" and outcome.char_count < 120
        return [] if ok else [f"{name} scanned char_count={outcome.char_count}"]
    if layout == "two_column":
        ok = outcome.parser_tier == "docling" and outcome.overlap_ratio > 0.25
        return [] if ok else [f"{name} overlap={outcome.overlap_ratio}"]
    return _fast_problems(name, filename, outcome)


def check_quarantine(name: str, outcome: ParseOutcome) -> list[str]:
    flags = outcome.parsed.opt_in_attributes
    labeled = (flags.photo, flags.dob, flags.marital_status, flags.nationality)
    return [f"{name} opt-in inactive" for flag in labeled if flag.active or not flag.value]


def check_nodes(name: str, outcome: ParseOutcome) -> list[str]:
    if not outcome.parsed.truth_nodes:
        return [f"{name} missing truth nodes"]
    problems: list[str] = []
    for node in outcome.parsed.truth_nodes:
        excerpt = node.evidence[0].raw_excerpt if node.evidence else ""
        bad_status = node.status != "extracted" or node.source != "resume_upload"
        if bad_status or not excerpt:
            problems.append(f"{name} node {node.node_type}")
    return problems


def check_locale(name: str, country: str, outcome: ParseOutcome) -> list[str]:
    problems: list[str] = []
    if country == "de_dach" and not _has_cefr(outcome):
        problems.append(f"{name} missing CEFR")
    if country == "gulf_mena" and not _has_arabic(outcome):
        problems.append(f"{name} missing Arabic")
    if "facts_need_confirmation" not in outcome.detected_gaps:
        problems.append(f"{name} missing gap")
    return problems


def _fast_problems(name: str, filename: str, outcome: ParseOutcome) -> list[str]:
    engine: ParserEngine = "mammoth" if filename.endswith(".docx") else "pdfplumber"
    problems: list[str] = []
    if outcome.parser_tier != "fast" or outcome.parser_engine != engine:
        problems.append(f"{name} tier={outcome.parser_tier} engine={outcome.parser_engine}")
    heuristics = outcome.char_count < 120 or outcome.overlap_ratio > 0.25 or outcome.complex_tables
    if heuristics:
        problems.append(f"{name} heuristics char={outcome.char_count}")
    if outcome.elapsed_ms >= 2000:
        problems.append(f"{name} elapsed_ms={outcome.elapsed_ms}")
    return problems


def _has_cefr(outcome: ParseOutcome) -> bool:
    fluencies = " ".join(item.fluency for item in outcome.parsed.languages)
    return _LEVEL.search(fluencies) is not None


def _has_arabic(outcome: ParseOutcome) -> bool:
    summary = outcome.parsed.basics.summary or ""
    return any("\u0600" <= char <= "\u06ff" for char in summary)


def _score(
    expected: list[dict[str, str]],
    parsed: list[object],
    fields: tuple[str, str, str],
    values: _Values,
) -> tuple[int, int, list[str]]:
    hit = 0
    total = 0
    misses: list[str] = []
    remaining = list(parsed)
    anchor, second, third = fields
    for item in expected:
        total += 3
        match = _take(remaining, values, item, anchor)
        if match is None:
            misses.append(item[anchor])
            continue
        hit += 1
        got = values(match)
        hit += _field(item[second], got[second], misses)
        hit += _field(item[third], got[third], misses)
    return hit, total, misses


def _take(rows: list[object], values: _Values, item: dict[str, str], anchor: str) -> object | None:
    for row in rows:
        if _norm(values(row)[anchor]) == _norm(item[anchor]):
            rows.remove(row)
            return row
    return None


def _work_values(row: object) -> dict[str, str]:
    if not isinstance(row, WorkEntry):
        raise TypeError("work row")
    dates = f"{row.startDate} - {row.endDate}"
    return {"employer": row.name, "title": row.position, "dates": dates}


def _edu_values(row: object) -> dict[str, str]:
    if not isinstance(row, EducationEntry):
        raise TypeError("education row")
    dates = f"{row.startDate} - {row.endDate}"
    return {"institution": row.institution, "degree": row.studyType, "dates": dates}


def _field(expected: str, actual: str, misses: list[str]) -> int:
    if _norm(expected) == _norm(actual):
        return 1
    misses.append(f"{expected} != {actual}")
    return 0


def _rows(value: object) -> list[dict[str, str]]:
    if not isinstance(value, list):
        raise TypeError("expected a list of field rows")
    rows: list[dict[str, str]] = []
    for item in value:
        if not isinstance(item, dict):
            raise TypeError("expected a field object")
        rows.append({str(key): str(cell) for key, cell in item.items()})
    return rows


def _norm(value: str) -> str:
    collapsed = value.casefold().replace("\u2013", "-").replace("\u2014", "-")
    return re.sub(r"\s+", " ", collapsed).strip()
