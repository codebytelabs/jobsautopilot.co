"""Offline parser recall, escalation, storage key, and magic-byte rejection."""

from __future__ import annotations

import hashlib
import warnings
from typing import cast

import pdfplumber
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.core.hatchet import ProfileParsedEvent, ResumeUploadedEvent
from app.core.storage import S3ClientProtocol
from app.parsers.events import ValidatingEventSink
from app.parsers.layout import WordBox, multi_column_overlap_ratio, needs_docling
from app.parsers.models import ParserEngine
from app.parsers.storage_port import R2UploadStore, StoredUpload
from app.routers import resumes as resumes_router
from app.routers.resumes import (
    get_current_user,
    get_docling_extract,
    get_event_sink,
    get_upload_store,
)
from tests.parser_score import FIXTURES, load_cases, sidecar_docling, walk_fixtures

REPO = FIXTURES.parents[1]
USER_ID = "11111111-1111-4111-8111-111111111111"
UPLOAD_ID = "44444444-4444-4444-8444-444444444444"
DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"


def test_docling_package_is_not_imported_at_import() -> None:
    import sys

    import app.parsers.docling_fallback as fallback

    assert "docling" not in sys.modules
    assert callable(fallback.extract_with_docling)


def test_escalation_thresholds_and_column_overlap() -> None:
    assert needs_docling(char_count=119, overlap_ratio=0.0, complex_tables=False)
    assert needs_docling(char_count=400, overlap_ratio=0.26, complex_tables=False)
    assert needs_docling(char_count=400, overlap_ratio=0.0, complex_tables=True)
    assert not needs_docling(char_count=120, overlap_ratio=0.25, complex_tables=False)
    left = [WordBox(0, 400) for _ in range(5)]
    right = [WordBox(300, 600) for _ in range(5)]
    assert multi_column_overlap_ratio([*left, *right], 612) > 0.25
    single = [WordBox(40, 120) for _ in range(8)]
    assert multi_column_overlap_ratio(single, 612) == 0.0


def test_field_recall_is_at_least_92_percent() -> None:
    pct, fast_max_ms, problems = walk_fixtures()
    print(f"FIELD_RECALL_PCT {pct:.2f}")
    warnings.warn(f"FIELD_RECALL_PCT {pct:.2f}", UserWarning, stacklevel=1)
    assert pct >= 92.0, problems
    assert problems == []
    assert fast_max_ms < 2000


def test_catalog_covers_eight_country_packs() -> None:
    cases = load_cases()
    packs = {str(expected["country_pack"]) for _resume, expected in cases}
    assert len(cases) == 25
    assert packs == {"us", "uk", "de_dach", "nl_eu", "sg_apac", "au", "in", "gulf_mena"}


def test_india_resume_is_multipage() -> None:
    with pdfplumber.open(FIXTURES / "in-01-iyer.pdf") as pdf:
        assert len(pdf.pages) >= 2


def test_main_py_mounts_resume_router() -> None:
    text = (REPO / "services/engine/app/main.py").read_text(encoding="utf-8")
    assert "include_router(resumes_router)" in text


def test_disguised_mz_pdf_is_400() -> None:
    store = _RecordingStore()
    client = _client(store, _ListSink())
    disguised = b"MZ\x90\x00disguised-executable"
    files = {"file": ("malware.pdf", disguised, "application/pdf")}
    response = client.post("/internal/resumes/parse", files=files)
    assert response.status_code == 400
    assert response.json()["error"] == "unsupported_signature"
    assert store.objects == {}


def test_parse_route_stores_upload_and_builds_events() -> None:
    samples = (
        ("us-01-rivera.pdf", "application/pdf", "pdfplumber"),
        ("us-03-chen.docx", DOCX_MIME, "mammoth"),
    )
    for filename, mime, engine in samples:
        _assert_upload_event(filename, mime, cast(ParserEngine, engine))


def test_r2_upload_store_uses_uploads_key() -> None:
    payload = (FIXTURES / "uk-01-shaw.pdf").read_bytes()
    fake = _FakeS3()
    store = R2UploadStore(client=cast(S3ClientProtocol, fake))
    stored = store.put_upload(USER_ID, UPLOAD_ID, payload, "application/pdf")
    assert stored.key == f"users/{USER_ID}/uploads/{UPLOAD_ID}"
    assert fake.kwargs.get("Key") == stored.key
    assert stored.sha256 == hashlib.sha256(payload).hexdigest()


def _assert_upload_event(filename: str, mime: str, engine: ParserEngine) -> None:
    payload = (FIXTURES / filename).read_bytes()
    store = _RecordingStore()
    sink = _ListSink()
    response = _client(store, sink).post(
        "/internal/resumes/parse",
        data={"upload_id": UPLOAD_ID},
        files={"file": (filename, payload, mime)},
    )
    assert response.status_code == 200, response.text
    body = response.json()
    assert isinstance(body, dict)
    assert body["storage_key"] == f"users/{USER_ID}/uploads/{UPLOAD_ID}"
    assert store.objects[str(body["storage_key"])] == payload
    _construct_events(body, payload, engine)
    assert [name for name, _payload in sink.events] == ["resume.uploaded", "profile.parsed"]


def _construct_events(body: dict[str, object], payload: bytes, engine: ParserEngine) -> None:
    events = body["events"]
    assert isinstance(events, dict)
    uploaded_raw = events["resume.uploaded"]
    parsed_raw = events["profile.parsed"]
    assert isinstance(uploaded_raw, dict)
    assert isinstance(parsed_raw, dict)
    uploaded = _uploaded_event(payload, uploaded_raw)
    count = int(str(parsed_raw["extracted_node_count"]))
    parsed = ProfileParsedEvent(
        user_id=USER_ID,
        document_id=UPLOAD_ID,
        extracted_node_count=count,
        parser_engine=engine,
    )
    assert uploaded.sha256 == uploaded_raw["sha256"]
    assert parsed.parser_engine == parsed_raw["parser_engine"]
    assert parsed.extracted_node_count > 0


def _uploaded_event(payload: bytes, raw: dict[str, object]) -> ResumeUploadedEvent:
    mime = raw["mime_type"]
    if mime == "application/pdf":
        mime_type = "application/pdf"
    elif mime == DOCX_MIME:
        mime_type = DOCX_MIME
    else:
        raise AssertionError(mime)
    return ResumeUploadedEvent(
        user_id=USER_ID,
        document_id=UPLOAD_ID,
        storage_key=f"users/{USER_ID}/uploads/{UPLOAD_ID}",
        mime_type=mime_type,
        sha256=hashlib.sha256(payload).hexdigest(),
        size_bytes=len(payload),
    )


class _RecordingStore:
    def __init__(self) -> None:
        self.objects: dict[str, bytes] = {}

    def put_upload(
        self, user_id: str, upload_id: str, data: bytes, content_type: str
    ) -> StoredUpload:
        key = f"users/{user_id}/uploads/{upload_id}"
        self.objects[key] = data
        return StoredUpload(
            key=key,
            sha256=hashlib.sha256(data).hexdigest(),
            size_bytes=len(data),
            content_type=content_type,
        )


class _ListSink:
    def __init__(self) -> None:
        self.events: list[tuple[str, dict[str, object]]] = []

    def publish(self, name: str, payload: dict[str, object]) -> None:
        ValidatingEventSink().publish(name, payload)
        self.events.append((name, payload))


class _FakeS3:
    def __init__(self) -> None:
        self.kwargs: dict[str, object] = {}

    def put_object(self, **kwargs: object) -> object:
        self.kwargs = kwargs
        return {}


def _client(store: _RecordingStore, sink: _ListSink) -> TestClient:
    app = FastAPI()
    app.include_router(resumes_router.router)
    app.dependency_overrides[get_current_user] = _user
    app.dependency_overrides[get_upload_store] = lambda: store
    app.dependency_overrides[get_event_sink] = lambda: sink
    app.dependency_overrides[get_docling_extract] = lambda: sidecar_docling
    return TestClient(app)


async def _user() -> object:
    return _Claims(USER_ID, "req-parser-test")


class _Claims:
    def __init__(self, user_id: str, request_id: str) -> None:
        self.user_id = user_id
        self.request_id = request_id
