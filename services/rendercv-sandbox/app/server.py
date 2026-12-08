"""Health and compile endpoints with Bearer auth and in-process RenderCV + Typst."""

from __future__ import annotations

import os
from contextlib import asynccontextmanager
from typing import Literal

from fastapi import Depends, FastAPI, Header, HTTPException
from pydantic import BaseModel

from app.compiler import (
    compile_cover_letter,
    compile_cv_source,
    compile_typst_source,
    warm_compiler,
)
from app.guards import CompileRejected, CompileResult, paper_for_pack, verify_bearer_token


@asynccontextmanager
async def _lifespan(_app: FastAPI):
    warm_compiler()
    yield


app = FastAPI(
    title="JobsAutopilot RenderCV sandbox",
    docs_url=None,
    redoc_url=None,
    lifespan=_lifespan,
)


class CompileBody(BaseModel):
    source: str | None = None
    yaml: str | None = None
    typstSource: str | None = None
    typst_source: str | None = None
    kind: Literal["cv", "cover_letter", "typst"] = "cv"
    paper: str | None = None
    pack_id: str = "us"
    targetPages: int | None = None
    target_pages: int | None = None


class HealthBody(BaseModel):
    status: str
    offline: bool
    engine: str = "rendercv-typst"


def _require_bearer_auth(authorization: str | None = Header(default=None)) -> None:
    try:
        verify_bearer_token(authorization)
    except CompileRejected as exc:
        raise HTTPException(
            status_code=exc.status,
            detail=exc.code,
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc


@app.get("/health", response_model=HealthBody)
@app.get("/healthz", response_model=HealthBody)
def health() -> HealthBody:
    return HealthBody(status="ok", offline=os.getenv("RENDERCV_OFFLINE_ONLY") == "true")


def _resolve_paper(body: CompileBody) -> str:
    if body.paper is None:
        return paper_for_pack(body.pack_id)
    return "letter" if body.paper.strip().lower() == "letter" else "a4"


def _resolve_target_pages(body: CompileBody) -> int | None:
    return body.targetPages if body.targetPages is not None else body.target_pages


def _resolve_typst_input(body: CompileBody) -> str | None:
    return body.typstSource or body.typst_source


def _dispatch_compile(body: CompileBody, default_kind: Literal["cv", "cover_letter", "typst"]) -> CompileResult:
    kind = body.kind if body.kind != "cv" else default_kind
    paper = _resolve_paper(body)
    target_pages = _resolve_target_pages(body)
    typst_input = _resolve_typst_input(body)

    if kind == "typst" or (typst_input and kind != "cover_letter"):
        raw_typst = typst_input or body.source or ""
        if not raw_typst.strip():
            raise CompileRejected("empty_typst_source", 400)
        return compile_typst_source(raw_typst, paper, target_pages=target_pages)

    if kind == "cover_letter":
        raw_cl = typst_input or body.yaml or body.source or ""
        if not raw_cl.strip():
            raise CompileRejected("invalid_cover_letter", 400)
        return compile_cover_letter(
            raw_cl,
            paper,
            is_typst=bool(typst_input),
            target_pages=target_pages,
        )

    raw_yaml = body.yaml or body.source or ""
    if not raw_yaml.strip():
        raise CompileRejected("invalid_cv_yaml", 400)
    return compile_cv_source(raw_yaml, paper, target_pages=target_pages)


def _format_response(result: CompileResult) -> dict[str, object]:
    return {
        "pdf_base64": result.pdf_base64,
        "page_count": result.page_count,
        "last_page_fill_ratio": result.last_page_fill_ratio,
        "ats_parse_score": result.ats_parse_score,
        "compile_ms": result.compile_ms,
        "paper": result.paper,
        "renderer": "rendercv-typst",
    }


@app.post("/compile", dependencies=[Depends(_require_bearer_auth)])
def compile_endpoint(body: CompileBody) -> dict[str, object]:
    try:
        result = _dispatch_compile(body, "cv")
    except CompileRejected as exc:
        raise HTTPException(status_code=exc.status, detail=exc.code) from exc
    return _format_response(result)


@app.post("/compile-typst", dependencies=[Depends(_require_bearer_auth)])
def compile_typst_endpoint(body: CompileBody) -> dict[str, object]:
    try:
        result = _dispatch_compile(body, "typst")
    except CompileRejected as exc:
        raise HTTPException(status_code=exc.status, detail=exc.code) from exc
    return _format_response(result)
