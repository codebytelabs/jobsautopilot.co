"""Build resume.uploaded and profile.parsed payloads. Does not call Hatchet."""

from __future__ import annotations

from typing import Literal, Protocol

from app.core.hatchet import ProfileParsedEvent, ResumeUploadedEvent
from app.parsers.errors import ResumeParseError
from app.parsers.models import ParserEngine

MimeType = Literal[
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]
_DOCX: MimeType = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"


class EventSink(Protocol):
    def publish(self, name: str, payload: dict[str, object]) -> None: ...


class ValidatingEventSink:
    """Validate event payloads and drop them. No live Hatchet publish."""

    def publish(self, name: str, payload: dict[str, object]) -> None:
        if name == "resume.uploaded":
            ResumeUploadedEvent.model_validate(payload)
            return
        if name == "profile.parsed":
            ProfileParsedEvent.model_validate(payload)
            return
        raise ResumeParseError("unknown_event", "Unsupported workflow event.", 500)


def emit_parse_events(
    sink: EventSink,
    *,
    user_id: str,
    document_id: str,
    storage_key: str,
    mime_type: str,
    sha256: str,
    size_bytes: int,
    extracted_node_count: int,
    parser_engine: ParserEngine,
) -> dict[str, dict[str, object]]:
    uploaded = resume_uploaded_payload(
        user_id=user_id,
        document_id=document_id,
        storage_key=storage_key,
        mime_type=mime_type,
        sha256=sha256,
        size_bytes=size_bytes,
    )
    parsed = profile_parsed_payload(
        user_id=user_id,
        document_id=document_id,
        extracted_node_count=extracted_node_count,
        parser_engine=parser_engine,
    )
    sink.publish("resume.uploaded", uploaded)
    sink.publish("profile.parsed", parsed)
    return {"resume.uploaded": uploaded, "profile.parsed": parsed}


def resume_uploaded_payload(
    *,
    user_id: str,
    document_id: str,
    storage_key: str,
    mime_type: str,
    sha256: str,
    size_bytes: int,
) -> dict[str, object]:
    payload: dict[str, object] = {
        "user_id": user_id,
        "document_id": document_id,
        "storage_key": storage_key,
        "mime_type": coerce_mime(mime_type),
        "sha256": sha256,
        "size_bytes": size_bytes,
    }
    ResumeUploadedEvent.model_validate(payload)
    return payload


def profile_parsed_payload(
    *,
    user_id: str,
    document_id: str,
    extracted_node_count: int,
    parser_engine: ParserEngine,
) -> dict[str, object]:
    payload: dict[str, object] = {
        "user_id": user_id,
        "document_id": document_id,
        "extracted_node_count": extracted_node_count,
        "parser_engine": parser_engine,
    }
    ProfileParsedEvent.model_validate(payload)
    return payload


def coerce_mime(value: str) -> MimeType:
    if value == "application/pdf":
        return "application/pdf"
    if value == _DOCX:
        return _DOCX
    raise ResumeParseError("unsupported_signature", "Unsupported resume content type.", 400)
