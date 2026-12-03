"""Map plain resume text into JSON Resume fields and truth-node drafts."""

from __future__ import annotations

import hashlib

from app.parsers.models import (
    CertificateEntry,
    EducationEntry,
    LanguageEntry,
    NodeType,
    SkillEntry,
    TruthEvidenceDraft,
    TruthNodeDraft,
    WorkEntry,
)

_NODE_TYPES: dict[str, NodeType] = {
    "employment": "employment",
    "education": "education",
    "language": "language",
    "skill": "skill",
    "certification": "certification",
}


def evidence_for(text: str) -> TruthEvidenceDraft:
    excerpt = text.strip()[:480]
    digest = hashlib.sha256(excerpt.encode("utf-8")).hexdigest()
    return TruthEvidenceDraft(raw_excerpt=excerpt, sha256_digest=digest)


def work_node(job: WorkEntry) -> TruthNodeDraft:
    dates = f"{job.startDate} - {job.endDate}"
    text = f"{job.position} at {job.name} ({dates})"
    data = {"employer": job.name, "title": job.position, "dates": dates, "summary": job.summary}
    return _node("employment", text, data)


def education_node(item: EducationEntry) -> TruthNodeDraft:
    dates = f"{item.startDate} - {item.endDate}"
    text = f"{item.studyType} at {item.institution} ({dates})"
    data = {"institution": item.institution, "degree": item.studyType, "dates": dates}
    return _node("education", text, data)


def language_node(item: LanguageEntry) -> TruthNodeDraft:
    text = f"{item.language} ({item.fluency})"
    return _node("language", text, {"language": item.language, "fluency": item.fluency})


def skill_node(item: SkillEntry) -> TruthNodeDraft:
    return _node("skill", item.name, {"name": item.name})


def certificate_node(item: CertificateEntry) -> TruthNodeDraft:
    return _node("certification", item.name, {"name": item.name})


def build_truth_nodes(
    work: list[WorkEntry],
    education: list[EducationEntry],
    languages: list[LanguageEntry],
    skills: list[SkillEntry],
    certificates: list[CertificateEntry],
) -> list[TruthNodeDraft]:
    nodes: list[TruthNodeDraft] = [work_node(job) for job in work]
    nodes.extend(education_node(item) for item in education)
    nodes.extend(language_node(item) for item in languages)
    nodes.extend(skill_node(item) for item in skills)
    nodes.extend(certificate_node(item) for item in certificates)
    return nodes


def _node(node_type: str, text: str, data: dict[str, str]) -> TruthNodeDraft:
    resolved = _NODE_TYPES.get(node_type)
    if resolved is None:
        raise ValueError(f"unsupported node type {node_type}")
    return TruthNodeDraft(
        node_type=resolved,
        canonical_text=text,
        structured_data=data,
        evidence=[evidence_for(text)],
    )
