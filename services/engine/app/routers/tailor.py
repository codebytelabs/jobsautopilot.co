"""Tailor stream and export. Parent mounts this router."""

from __future__ import annotations

from fastapi import APIRouter
from fastapi.responses import JSONResponse, PlainTextResponse
from pydantic import BaseModel

from app.tailoring.export_gate import Claim
from app.tailoring.stream import export_http, tailor_frames

router = APIRouter()


class ExportBody(BaseModel):
    verified: bool
    truth_node_ids: list[str]
    fact_status: str


@router.post("/internal/tailor/{job_id}")
def start_tailor(job_id: str) -> JSONResponse:
    return JSONResponse({"run_id": job_id, "status": "accepted"}, status_code=202)


@router.get("/internal/tailor/{run_id}/stream")
def stream_tailor(run_id: str) -> PlainTextResponse:
    return PlainTextResponse(tailor_frames(run_id), media_type="text/event-stream")


@router.post("/internal/documents/{document_id}/export")
def export_document(document_id: str, body: ExportBody) -> JSONResponse:
    claim = Claim(body.verified, tuple(body.truth_node_ids), body.fact_status)
    status, code = export_http((claim,))
    if status != 200:
        return JSONResponse({"error": code, "document_id": document_id}, status_code=status)
    return JSONResponse({"document_id": document_id, "url": "signed://5m"}, status_code=200)
