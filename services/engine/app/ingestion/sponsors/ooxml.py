"""OOXML worksheet reader: zipfile plus xml.etree, guarded by defusedxml."""

from __future__ import annotations

import io
import zipfile
from xml.etree import ElementTree as ET

from defusedxml.ElementTree import fromstring as safe_fromstring  # type: ignore[import-untyped]

_NS = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"


def read_xlsx_rows(data: bytes) -> list[list[str]]:
    """Return the first worksheet as a grid of strings."""
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        shared = _shared_strings(archive)
        sheet = _sheet_bytes(archive)
    return _rows(xml_root(sheet), shared)


def xml_root(payload: bytes) -> ET.Element:
    """Reject unsafe XML, then parse the sheet with xml.etree."""
    safe_fromstring(payload)
    return ET.fromstring(payload)


def _shared_strings(archive: zipfile.ZipFile) -> list[str]:
    if "xl/sharedStrings.xml" not in archive.namelist():
        return []
    root = xml_root(archive.read("xl/sharedStrings.xml"))
    return [_si_text(node) for node in root.findall(f"{_NS}si")]


def _si_text(node: ET.Element) -> str:
    return "".join(item.text or "" for item in node.iter(f"{_NS}t"))


def _sheet_bytes(archive: zipfile.ZipFile) -> bytes:
    names = archive.namelist()
    if "xl/worksheets/sheet1.xml" in names:
        return archive.read("xl/worksheets/sheet1.xml")
    sheets = sorted(name for name in names if name.startswith("xl/worksheets/sheet"))
    if not sheets:
        raise ValueError("xlsx has no worksheet")
    return archive.read(sheets[0])


def _rows(root: ET.Element, shared: list[str]) -> list[list[str]]:
    return [_one_row(row, shared) for row in root.iter(f"{_NS}row")]


def _one_row(row: ET.Element, shared: list[str]) -> list[str]:
    cells: dict[int, str] = {}
    cursor = 0
    for cell in row.findall(f"{_NS}c"):
        ref = cell.attrib.get("r", "")
        index = _col_index(ref) if ref else cursor
        cells[index] = _cell_text(cell, shared)
        cursor = index + 1
    if not cells:
        return []
    width = max(cells) + 1
    return [cells.get(index, "") for index in range(width)]


def _cell_text(cell: ET.Element, shared: list[str]) -> str:
    kind = cell.attrib.get("t", "")
    if kind == "inlineStr":
        return "".join(node.text or "" for node in cell.iter(f"{_NS}t"))
    value = cell.find(f"{_NS}v")
    raw = value.text if value is not None and value.text else ""
    if kind == "s" and raw.isdigit():
        index = int(raw)
        return shared[index] if index < len(shared) else ""
    return raw


def _col_index(ref: str) -> int:
    letters = "".join(ch for ch in ref if ch.isalpha())
    if not letters:
        return 0
    index = 0
    for ch in letters:
        index = index * 26 + (ord(ch.upper()) - 64)
    return index - 1
