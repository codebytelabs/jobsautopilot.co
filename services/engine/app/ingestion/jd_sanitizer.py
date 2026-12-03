"""Strip hidden HTML and unicode controls before any model sees a job post."""

from __future__ import annotations

import re

from bs4 import BeautifulSoup, Comment, Tag

_HIDDEN = re.compile(
    r"(display\s*:\s*none|visibility\s*:\s*hidden|opacity\s*:\s*0|font-size\s*:\s*0)",
    re.IGNORECASE,
)
_CONTROLS = re.compile(
    "["
    "\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f"
    "\u00ad\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff"
    "\U000e0000-\U000e007f"
    "]"
)


def sanitize_jd(raw: str) -> str:
    soup = BeautifulSoup(raw, "lxml")
    _drop_hidden(soup)
    text = soup.get_text(" ", strip=True)
    return _CONTROLS.sub("", text)


def _drop_hidden(soup: BeautifulSoup) -> None:
    for tag_name in ("script", "style", "noscript"):
        for node in soup.find_all(tag_name):
            node.decompose()
    for comment in soup.find_all(string=lambda value: isinstance(value, Comment)):
        comment.extract()
    for tag in list(soup.find_all(True)):
        if isinstance(tag, Tag) and _style_hides(tag.get("style")):
            tag.decompose()


def _style_hides(style: str | list[str] | None) -> bool:
    if not isinstance(style, str):
        return False
    if _HIDDEN.search(style):
        return True
    compact = style.replace(" ", "").lower()
    return "color:#fff" in compact and "background:#fff" in compact
