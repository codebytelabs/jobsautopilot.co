"""JSON Resume-compatible parse schema plus extracted truth-node drafts."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

ParserEngine = Literal["pdfplumber", "mammoth", "docling"]
ParserTier = Literal["fast", "docling"]
NodeType = Literal[
    "employment",
    "achievement",
    "skill",
    "education",
    "certification",
    "project",
    "language",
    "award",
    "work_authorization",
    "preference",
    "contact",
]


class _Model(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid")


class ResumeLocation(_Model):
    address: str


class ResumeBasics(_Model):
    name: str
    email: str | None = None
    phone: str | None = None
    url: str | None = None
    summary: str | None = None
    label: str | None = None
    location: ResumeLocation | None = None


class WorkEntry(_Model):
    name: str
    position: str
    startDate: str
    endDate: str
    summary: str = ""
    highlights: list[str] = Field(default_factory=list)


class EducationEntry(_Model):
    institution: str
    area: str = ""
    studyType: str
    startDate: str
    endDate: str


class LanguageEntry(_Model):
    language: str
    fluency: str


class SkillEntry(_Model):
    name: str
    keywords: list[str] = Field(default_factory=list)


class CertificateEntry(_Model):
    name: str
    date: str | None = None
    issuer: str | None = None


class OptInFlag(_Model):
    value: str | None = None
    active: bool = False


class OptInAttributes(_Model):
    photo: OptInFlag = Field(default_factory=OptInFlag)
    dob: OptInFlag = Field(default_factory=OptInFlag)
    marital_status: OptInFlag = Field(default_factory=OptInFlag)
    nationality: OptInFlag = Field(default_factory=OptInFlag)


class TruthEvidenceDraft(_Model):
    evidence_kind: Literal["text_excerpt"] = "text_excerpt"
    raw_excerpt: str
    sha256_digest: str


class TruthNodeDraft(_Model):
    node_type: NodeType
    canonical_text: str
    status: Literal["extracted"] = "extracted"
    source: Literal["resume_upload"] = "resume_upload"
    extraction_conf: float = Field(default=0.91, ge=0.0, le=1.0)
    structured_data: dict[str, str]
    evidence: list[TruthEvidenceDraft]


class ParsedResumeSchema(_Model):
    basics: ResumeBasics
    work: list[WorkEntry]
    education: list[EducationEntry]
    languages: list[LanguageEntry]
    skills: list[SkillEntry]
    certificates: list[CertificateEntry]
    truth_nodes: list[TruthNodeDraft]
    opt_in_attributes: OptInAttributes


class ParseOutcome(_Model):
    parsed: ParsedResumeSchema
    detected_gaps: list[str]
    parser_tier: ParserTier
    parser_engine: ParserEngine
    char_count: int = Field(ge=0)
    overlap_ratio: float = Field(ge=0.0)
    complex_tables: bool
    elapsed_ms: float = Field(ge=0.0)
