"""Build the structured payload the TypeScript docx generator accepts."""

from __future__ import annotations

from collections.abc import Callable
from typing import TypedDict


class Contact(TypedDict):
    full_name: str
    email: str
    phone: str
    location: str


class Section(TypedDict):
    key: str
    heading: str
    paragraphs: list[str]
    entries: list[dict[str, str]]


class ResumePayload(TypedDict):
    country_pack: str
    contact: Contact
    sections: list[Section]


Runner = Callable[[ResumePayload], bytes]


def build_payload(country_pack: str, full_name: str, summary: str) -> ResumePayload:
    return {
        "country_pack": country_pack,
        "contact": {
            "full_name": full_name,
            "email": "ada@example.com",
            "phone": "+1 555 0100",
            "location": "Boston",
        },
        "sections": [
            {"key": "summary", "heading": "Summary", "paragraphs": [summary], "entries": []},
        ],
    }


def render_docx(payload: ResumePayload, runner: Runner) -> bytes:
    return runner(payload)
