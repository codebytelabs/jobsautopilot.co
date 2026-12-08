"""Tests for in-process RenderCV + Typst compiler, compaction, ATS QA, and Bearer auth."""

from __future__ import annotations

import base64

import pytest
from fastapi.testclient import TestClient

from app.ats_qa import recall_ratio, recall_score
from app.compiler import compact_to_pages, compile_cv_source, compile_typst_source
from app.guards import CompileRejected, verify_bearer_token
from app.server import app

_REALISTIC_CV_YAML = """\
cv:
  name: "Alex Rivera"
  location: "San Francisco, CA"
  email: "alex.rivera@example.com"
  phone: "+1 (415) 555-0194"
  website: "https://alexrivera.dev/"
  social_networks:
    - network: "LinkedIn"
      username: "alexrivera"
    - network: "GitHub"
      username: "alexrivera"
  sections:
    "Summary":
      - "Principal engineer scaling Go and C# payment pipelines."
    "Skills":
      - label: "Languages"
        details: "Go, TypeScript, Python, C#"
    "Experience":
      - company: "PayFlow Systems"
        position: "Staff Infrastructure Engineer"
        location: "San Francisco, CA"
        date: "2023 – Present"
        highlights:
          - "Architected Kafka payment pipelines processing 42,000 events/sec at 18ms p99 latency."
          - "Scaled multi-cluster PostgreSQL failover, cutting p99 latency by 38%."
design:
  theme: "harvard"
  page:
    size: "us-letter"
    show_footer: false
    show_top_note: false
"""


def _build_overflow_cv_yaml() -> str:
    entries = []
    for idx in range(1, 13):
        entries.append(
            f"""      - company: "Company {idx} Labs"
        position: "Senior Software Engineer"
        location: "San Francisco, CA"
        date: "202{idx % 5} – Present"
        highlights:
          - "Led distributed platform migration reducing tail latency by {15 + idx}% across core APIs."
          - "Designed automated Typst resume rendering pipeline with zero downtime deployments."
          - "Mentored {3 + idx} engineers and established production SLO observability dashboards."
"""
        )
    return (
        'cv:\n  name: "Jordan Taylor"\n  email: "jordan@example.com"\n'
        '  sections:\n    "Experience":\n'
        + "".join(entries)
        + 'design:\n  theme: "classic"\n  page:\n    size: "us-letter"\n    top_margin: "0.75in"\n    bottom_margin: "0.75in"\n'
    )


def test_in_process_rendercv_compiles_realistic_cv_without_false_ats_failure() -> None:
    result = compile_cv_source(_REALISTIC_CV_YAML, "letter")
    pdf_bytes = base64.b64decode(result.pdf_base64)
    assert pdf_bytes.startswith(b"%PDF-")
    assert result.page_count == 1.0
    assert result.paper == "letter"
    assert result.ats_parse_score >= 95.0
    assert recall_ratio(_REALISTIC_CV_YAML, pdf_bytes) >= 0.90
    assert recall_score(_REALISTIC_CV_YAML, pdf_bytes) >= 95.0


def test_compact_to_pages_trims_overflow_to_target_page_count() -> None:
    overflow_yaml = _build_overflow_cv_yaml()
    uncompacted = compile_cv_source(overflow_yaml, "letter")
    assert uncompacted.page_count >= 2.0

    compacted = compact_to_pages(overflow_yaml, 1, paper="letter")
    pdf_bytes = base64.b64decode(compacted.pdf_base64)
    assert pdf_bytes.startswith(b"%PDF-")
    assert compacted.page_count == 1.0
    assert compacted.ats_parse_score >= 95.0


def test_compile_custom_typst_source_harvard_and_arabic() -> None:
    typst_doc = """\
#set page(paper: "a4", margin: 0.6in)
#set text(font: ("EB Garamond", "Liberation Serif"), size: 10.5pt)
= Elena Rostova
Principal Systems Architect · London, UK

== Experience
*Monzo Bank* — Staff Engineer (2022–Present)
- Scaled ledger microservices to 99.995% availability.
"""
    result = compile_typst_source(typst_doc, "a4")
    pdf_bytes = base64.b64decode(result.pdf_base64)
    assert pdf_bytes.startswith(b"%PDF-")
    assert result.page_count == 1.0
    assert result.paper == "a4"

    arabic_yaml = """\
cv:
  name: "Tariq Al-Mansoor"
  location: "Dubai, UAE"
  sections:
    summary:
      - "مهندس برمجيات أول متخصص في البنية التحتية السحابية."
"""
    arabic_res = compile_cv_source(arabic_yaml, "a4")
    assert base64.b64decode(arabic_res.pdf_base64).startswith(b"%PDF-")
    assert arabic_res.page_count >= 1.0


def test_ats_qa_handles_punctuation_urls_and_anchor_labels() -> None:
    yaml_with_links = """\
cv:
  name: "Sam Chen"
  phone: "+44 20 7946 0958"
  website: "https://www.samchen.io/work"
  social_networks:
    - network: "LinkedIn"
      username: "samchen"
    - network: "GitHub"
      username: "samchen-dev"
  sections:
    summary:
      - "See portfolio at [LinkedIn](https://linkedin.com/in/samchen) and built **C++** systems."
"""
    result = compile_cv_source(yaml_with_links, "a4")
    pdf_bytes = base64.b64decode(result.pdf_base64)
    assert recall_ratio(yaml_with_links, pdf_bytes) >= 0.90
    assert result.ats_parse_score >= 95.0


def test_bearer_auth_guard_unit_and_endpoints(monkeypatch: pytest.MonkeyPatch) -> None:
    verify_bearer_token(None, "")
    verify_bearer_token("Bearer secret-123", "secret-123")
    with pytest.raises(CompileRejected) as missing_err:
        verify_bearer_token(None, "secret-123")
    assert missing_err.value.status == 401

    with pytest.raises(CompileRejected) as wrong_err:
        verify_bearer_token("Bearer wrong-token", "secret-123")
    assert wrong_err.value.status == 401

    monkeypatch.setenv("RENDERCV_SANDBOX_TOKEN", "test-sandbox-secret")
    client = TestClient(app)

    assert client.get("/health").status_code == 200
    assert client.get("/healthz").status_code == 200

    unauth_compile = client.post("/compile", json={"yaml": _REALISTIC_CV_YAML, "paper": "letter"})
    assert unauth_compile.status_code == 401

    unauth_typst = client.post("/compile-typst", json={"typstSource": "= Hello", "paper": "a4"})
    assert unauth_typst.status_code == 401

    headers = {"Authorization": "Bearer test-sandbox-secret"}
    ok_cv = client.post(
        "/compile",
        headers=headers,
        json={"kind": "cv", "yaml": _REALISTIC_CV_YAML, "paper": "letter", "targetPages": 1},
    )
    assert ok_cv.status_code == 200
    cv_body = ok_cv.json()
    assert cv_body["renderer"] == "rendercv-typst"
    assert cv_body["page_count"] == 1.0
    assert base64.b64decode(cv_body["pdf_base64"]).startswith(b"%PDF-")

    ok_cl = client.post(
        "/compile",
        headers=headers,
        json={
            "kind": "cover_letter",
            "yaml": "sender: Alex Rivera\ncompany: Stripe\nbody: Excited to join the Payments Infrastructure team.",
            "paper": "letter",
        },
    )
    assert ok_cl.status_code == 200
    assert ok_cl.json()["renderer"] == "rendercv-typst"

    ok_typst = client.post(
        "/compile-typst",
        headers=headers,
        json={"kind": "typst", "typstSource": "= Custom Cover\nDear Team,", "paper": "a4"},
    )
    assert ok_typst.status_code == 200
    assert ok_typst.json()["renderer"] == "rendercv-typst"
