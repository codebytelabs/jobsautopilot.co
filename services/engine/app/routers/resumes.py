"""POST /internal/resumes/parse. Parent mounts this router; this module does not."""

from __future__ import annotations

import os
import re
import uuid
from collections.abc import Callable
from typing import Annotated, cast

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict, ValidationError
from starlette.datastructures import UploadFile

from app.core.storage import StorageValidationError
from app.parsers.docling_fallback import extract_with_docling
from app.parsers.errors import ResumeParseError
from app.parsers.events import EventSink, ValidatingEventSink, coerce_mime, emit_parse_events
from app.parsers.magic import assert_supported_resume
from app.parsers.models import ParseOutcome
from app.parsers.router import DoclingExtract, parse_resume_bytes
from app.parsers.storage_port import MemoryUploadStore, R2UploadStore, ResumeUploadStore

router = APIRouter()
_CACHE: dict[tuple[str, str], dict[str, object]] = {}
_UUID = re.compile(
    r"^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$"
)


class UploadReplay(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid")
    upload_id: str


def _load_current_user() -> Callable[..., object]:
    try:
        from app.core.auth import get_current_user as dependency
    except ImportError:
        return _auth_unavailable
    return cast(Callable[..., object], dependency)


async def _auth_unavailable(_request: Request) -> object:
    raise HTTPException(status_code=401, detail="auth_unavailable")


get_current_user = _load_current_user()


def get_upload_store() -> ResumeUploadStore:
    if os.getenv("JA_RESUME_STORAGE", "r2") == "memory":
        return MemoryUploadStore()
    return R2UploadStore()


def get_event_sink() -> EventSink:
    return ValidatingEventSink()


def get_docling_extract() -> DoclingExtract:
    return extract_with_docling


@router.post("/internal/resumes/parse")
async def parse_uploaded_resume(
    request: Request,
    user: Annotated[object, Depends(get_current_user)],
    store: Annotated[ResumeUploadStore, Depends(get_upload_store)],
    sink: Annotated[EventSink, Depends(get_event_sink)],
    docling: Annotated[DoclingExtract, Depends(get_docling_extract)],
) -> JSONResponse:
    try:
        return await _dispatch(request, user, store, sink, docling)
    except ResumeParseError as exc:
        return _error(exc.status_code, exc.code, exc.message)
    except StorageValidationError as exc:
        return _error(400, "unsupported_signature", str(exc))
    except ValidationError:
        return _error(422, "invalid_event", "Event payload was rejected.")


async def _dispatch(
    request: Request,
    user: object,
    store: ResumeUploadStore,
    sink: EventSink,
    docling: DoclingExtract,
) -> JSONResponse:
    if "application/json" in request.headers.get("content-type", ""):
        return await _replay(request, user)
    return await _ingest(request, user, store, sink, docling)


async def _replay(request: Request, user: object) -> JSONResponse:
    payload = UploadReplay.model_validate(await request.json())
    cached = _CACHE.get((_require_user_id(user), payload.upload_id))
    if cached is None:
        return _error(404, "upload_not_found", "Unknown upload.")
    return JSONResponse(status_code=200, content=cached)


async def _ingest(
    request: Request,
    user: object,
    store: ResumeUploadStore,
    sink: EventSink,
    docling: DoclingExtract,
) -> JSONResponse:
    data, filename, requested_id = await _read_upload(request)
    kind = assert_supported_resume(data)
    user_id = _require_user_id(user)
    upload_id = _choose_id(requested_id)
    outcome = parse_resume_bytes(data, filename=filename, docling_extract=docling)
    stored = store.put_upload(user_id, upload_id, data, coerce_mime(mime_for(kind)))
    events = emit_parse_events(
        sink,
        user_id=user_id,
        document_id=upload_id,
        storage_key=stored.key,
        mime_type=stored.content_type,
        sha256=stored.sha256,
        size_bytes=stored.size_bytes,
        extracted_node_count=len(outcome.parsed.truth_nodes),
        parser_engine=outcome.parser_engine,
    )
    body = _success_body(upload_id, stored.key, outcome, events)
    _CACHE[(user_id, upload_id)] = body
    return JSONResponse(status_code=200, content=body)


def _success_body(
    upload_id: str,
    storage_key: str,
    outcome: ParseOutcome,
    events: dict[str, dict[str, object]],
) -> dict[str, object]:
    dumped = (node.model_dump(mode="json") for node in outcome.parsed.truth_nodes)
    nodes = [cast(dict[str, object], node) for node in dumped]
    return {
        "upload_id": upload_id,
        "storage_key": storage_key,
        "parser_tier": outcome.parser_tier,
        "parser_engine": outcome.parser_engine,
        "draft_nodes": nodes,
        "detected_gaps": list(outcome.detected_gaps),
        "events": events,
    }


async def _read_upload(request: Request) -> tuple[bytes, str, str | None]:
    form = await request.form()
    uploaded = form.get("file")
    if not isinstance(uploaded, UploadFile):
        raise ResumeParseError("missing_file", "Resume file is required.", 400)
    data = await uploaded.read()
    if not isinstance(data, bytes):
        raise ResumeParseError("missing_file", "Resume file is required.", 400)
    raw_id = form.get("upload_id")
    upload_id = raw_id if isinstance(raw_id, str) else None
    return data, uploaded.filename or "upload", upload_id


def _require_user_id(user: object) -> str:
    candidate = getattr(user, "user_id", None)
    if not isinstance(candidate, str) or _UUID.fullmatch(candidate) is None:
        raise ResumeParseError("unauthenticated", "Authenticated user id is required.", 401)
    return candidate


def _choose_id(preferred: str | None) -> str:
    if preferred and _UUID.fullmatch(preferred):
        return preferred
    return str(uuid.uuid4())


def mime_for(kind: str) -> str:
    if kind == "pdf":
        return "application/pdf"
    return "application/vnd.openxmlformats-officedocument.wordprocessingml.document"


def _error(status_code: int, code: str, message: str) -> JSONResponse:
    return JSONResponse(status_code=status_code, content={"error": code, "message": message})
