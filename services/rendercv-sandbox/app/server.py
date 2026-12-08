"""Health and compile endpoints. Typst injection is rejected before any compile."""

from __future__ import annotations

import os

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

from app.compiler import compile_cv_source
from app.guards import CompileRejected, compile_resume

app = FastAPI(title="JobsAutopilot RenderCV sandbox", docs_url=None, redoc_url=None)


class CompileBody(BaseModel):
    source: str
    paper: str | None = None
    pack_id: str = "us"


class HealthBody(BaseModel):
    status: str
    offline: bool


@app.get("/healthz", response_model=HealthBody)
def healthz() -> HealthBody:
    return HealthBody(status="ok", offline=os.getenv("RENDERCV_OFFLINE_ONLY") == "true")


def _resolve_pack(body: CompileBody) -> str:
    if body.paper is None:
        return body.pack_id
    return "us" if body.paper.strip().lower() == "letter" else "a4"


@app.post("/compile")
def compile_endpoint(body: CompileBody) -> dict[str, object]:
    try:
        result = compile_resume(body.source, _resolve_pack(body), compile_cv_source)
    except CompileRejected as exc:
        raise HTTPException(status_code=exc.status, detail=exc.code) from exc
    return {
        "pdf_base64": result.pdf_base64,
        "page_count": result.page_count,
        "last_page_fill_ratio": result.last_page_fill_ratio,
        "ats_parse_score": result.ats_parse_score,
        "compile_ms": result.compile_ms,
        "paper": result.paper,
    }
