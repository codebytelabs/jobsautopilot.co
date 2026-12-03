"""Turn extracted resume text into a ParsedResumeSchema."""

from __future__ import annotations

import re

from app.parsers.models import (
    CertificateEntry,
    EducationEntry,
    LanguageEntry,
    OptInAttributes,
    OptInFlag,
    ParsedResumeSchema,
    ResumeBasics,
    ResumeLocation,
    SkillEntry,
    WorkEntry,
)
from app.parsers.truth_nodes import build_truth_nodes

_EMAIL = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")
_DATE_SPLIT = re.compile(r"\s+[-\u2013\u2014]\s+")
_YEAR = re.compile(r"(?:19|20)\d{2}")
_LANG = re.compile(r"^(.+?)\s+-\s+(.+)$")
_LEVEL = re.compile(r"\b(?:A1|A2|B1|B2|C1|C2|Native)\b", re.IGNORECASE)
_HEADERS: dict[str, str] = {
    "experience": "work",
    "work experience": "work",
    "professional experience": "work",
    "berufserfahrung": "work",
    "ervaring": "work",
    "education": "education",
    "ausbildung": "education",
    "opleiding": "education",
    "languages": "languages",
    "sprachen": "languages",
    "talen": "languages",
    "skills": "skills",
    "kenntnisse": "skills",
    "vaardigheden": "skills",
    "certifications": "certifications",
    "zertifizierungen": "certifications",
    "certificeringen": "certifications",
}
_DOB = re.compile(r"(?i)^(?:dob|date of birth|geburtsdatum)\s*:\s*(.+)$")
_NATION = re.compile(r"(?i)^(?:nationality|staatsangehörigkeit|nationaliteit)\s*:\s*(.+)$")
_MARITAL = re.compile(r"(?i)^(?:marital[\s_]*status|familienstand)\s*:\s*(.+)$")
_PHOTO = re.compile(r"(?i)^(?:photo|photograph|foto)\s*:\s*(.+)$")


def map_resume_text(text: str) -> ParsedResumeSchema:
    """Parse labeled resume blocks into JSON Resume fields and truth nodes."""
    lines = [line for line in (_clean_line(raw) for raw in text.splitlines()) if line]
    kept, opt_in = peel_opt_in(lines)
    preamble, sections = bucket_sections(kept)
    work = parse_work(sections.get("work", []))
    education = parse_education(sections.get("education", []))
    languages = parse_languages(sections.get("languages", []))
    skills = parse_skills(sections.get("skills", []))
    certificates = parse_certificates(sections.get("certifications", []))
    return ParsedResumeSchema(
        basics=basics_from(preamble, "\n".join(kept)),
        work=work,
        education=education,
        languages=languages,
        skills=skills,
        certificates=certificates,
        truth_nodes=build_truth_nodes(work, education, languages, skills, certificates),
        opt_in_attributes=opt_in,
    )


def detect_gaps(parsed: ParsedResumeSchema) -> list[str]:
    """Flag extracted-but-unconfirmed facts and missing contact, work, or levels."""
    gaps = ["facts_need_confirmation"]
    if parsed.basics.email is None:
        gaps.append("missing_email")
    if not parsed.work:
        gaps.append("missing_employment")
    if not parsed.education:
        gaps.append("missing_education")
    if any(not re.search(r"\d|%", job.summary) for job in parsed.work):
        gaps.append("missing_metric")
    if parsed.languages and not any(_LEVEL.search(item.fluency) for item in parsed.languages):
        gaps.append("missing_language_level")
    return gaps


def peel_opt_in(lines: list[str]) -> tuple[list[str], OptInAttributes]:
    kept: list[str] = []
    found: dict[str, str] = {}
    for line in lines:
        matched = _match_opt(line)
        if matched is None:
            kept.append(line)
            continue
        found[matched[0]] = matched[1]
    return kept, _opt_in(found)


def bucket_sections(lines: list[str]) -> tuple[list[str], dict[str, list[str]]]:
    preamble: list[str] = []
    sections: dict[str, list[str]] = {}
    current: str | None = None
    for line in lines:
        key = _HEADERS.get(line.casefold())
        if key is not None:
            current = key
            sections.setdefault(key, [])
            continue
        if current is None:
            preamble.append(line)
        else:
            sections[current].append(line)
    return preamble, sections


def parse_work(lines: list[str]) -> list[WorkEntry]:
    jobs: list[WorkEntry] = []
    for block in split_blocks(lines):
        job = _as_work(block)
        if job is not None:
            jobs.append(job)
    return jobs


def parse_education(lines: list[str]) -> list[EducationEntry]:
    items: list[EducationEntry] = []
    for block in split_blocks(lines):
        item = _as_education(block)
        if item is not None:
            items.append(item)
    return items


def parse_languages(lines: list[str]) -> list[LanguageEntry]:
    found: list[LanguageEntry] = []
    for line in lines:
        match = _LANG.match(line)
        if match is None:
            continue
        found.append(LanguageEntry(language=match.group(1).strip(), fluency=match.group(2).strip()))
    return found


def parse_skills(lines: list[str]) -> list[SkillEntry]:
    skills: list[SkillEntry] = []
    for line in lines:
        if line == "---":
            continue
        for part in line.split(","):
            name = part.strip()
            if name:
                skills.append(SkillEntry(name=name))
    return skills


def parse_certificates(lines: list[str]) -> list[CertificateEntry]:
    certs: list[CertificateEntry] = []
    for line in lines:
        if line == "---":
            continue
        certs.append(CertificateEntry(name=line))
    return certs


def split_blocks(lines: list[str]) -> list[list[str]]:
    blocks: list[list[str]] = []
    current: list[str] = []
    for line in lines:
        if line == "---":
            if current:
                blocks.append(current)
                current = []
            continue
        current.append(line)
    if current:
        blocks.append(current)
    return blocks


def basics_from(preamble: list[str], text: str) -> ResumeBasics:
    found = _EMAIL.search(text)
    return ResumeBasics(
        name=preamble[0] if preamble else "Candidate",
        email=found.group(0) if found else None,
        location=_location(preamble),
        summary=_summary(preamble),
    )


def _clean_line(raw: str) -> str:
    cleaned = raw.strip().lstrip("#").strip().replace("**", "").replace("`", "")
    return cleaned.replace("\u2013", "-").replace("\u2014", "-")


def _match_opt(line: str) -> tuple[str, str] | None:
    patterns = (
        ("dob", _DOB),
        ("nationality", _NATION),
        ("marital_status", _MARITAL),
        ("photo", _PHOTO),
    )
    for key, pattern in patterns:
        match = pattern.match(line)
        if match is not None:
            return key, match.group(1).strip()
    return None


def _opt_in(found: dict[str, str]) -> OptInAttributes:
    return OptInAttributes(
        photo=OptInFlag(value=found.get("photo"), active=False),
        dob=OptInFlag(value=found.get("dob"), active=False),
        marital_status=OptInFlag(value=found.get("marital_status"), active=False),
        nationality=OptInFlag(value=found.get("nationality"), active=False),
    )


def _as_work(block: list[str]) -> WorkEntry | None:
    if len(block) < 3:
        return None
    span = _split_dates(block[2])
    if span is None:
        return None
    summary = " ".join(block[3:]).strip()
    highlights = [summary] if summary else []
    return WorkEntry(
        name=block[1],
        position=block[0],
        startDate=span[0],
        endDate=span[1],
        summary=summary,
        highlights=highlights,
    )


def _as_education(block: list[str]) -> EducationEntry | None:
    if len(block) < 3:
        return None
    span = _split_dates(block[2])
    if span is None:
        return None
    return EducationEntry(
        institution=block[1],
        studyType=block[0],
        startDate=span[0],
        endDate=span[1],
    )


def _split_dates(raw: str) -> tuple[str, str] | None:
    parts = _DATE_SPLIT.split(raw.strip(), maxsplit=1)
    if len(parts) != 2 or not parts[0].strip() or not parts[1].strip():
        return None
    if _YEAR.search(parts[0]) is None:
        return None
    return parts[0].strip(), parts[1].strip()


def _location(preamble: list[str]) -> ResumeLocation | None:
    if len(preamble) < 2 or "@" in preamble[1]:
        return None
    return ResumeLocation(address=preamble[1])


def _summary(preamble: list[str]) -> str | None:
    extras = [line for line in preamble[2:] if "@" not in line]
    if not extras:
        return None
    return " ".join(extras)
