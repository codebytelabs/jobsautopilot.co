"""CSV, HTML, and xlsx table readers for sponsor fixtures."""

from __future__ import annotations

import csv
import io

from bs4 import BeautifulSoup, Tag

from app.ingestion.sponsors.ooxml import read_xlsx_rows


def as_bytes(data: bytes | str) -> bytes:
    """Accept fixture bytes or text."""
    if isinstance(data, bytes):
        return data
    return data.encode("utf-8")


def looks_like_html(payload: bytes) -> bool:
    """True when the payload starts with an HTML table or document."""
    sample = payload.lstrip()[:2000].lower()
    return b"<table" in sample or b"<html" in sample


def parse_int(value: str) -> int | None:
    """Parse a registry count, ignoring thousands separators."""
    cleaned = value.replace(",", "").strip()
    if not cleaned:
        return None
    try:
        return int(float(cleaned))
    except ValueError:
        return None


def sum_fields(row: dict[str, str], names: tuple[str, ...]) -> int:
    """Sum whichever of the named columns are present."""
    total = 0
    for name in names:
        parsed = parse_int(row.get(name, ""))
        if parsed is not None:
            total += parsed
    return total


def read_csv_dicts(data: bytes) -> list[dict[str, str]]:
    """Read a CSV into lower-cased header dictionaries."""
    reader = csv.DictReader(io.StringIO(data.decode("utf-8-sig")))
    rows: list[dict[str, str]] = []
    for raw in reader:
        item = {(key or "").strip().lower(): (value or "").strip() for key, value in raw.items()}
        if any(item.values()):
            rows.append(item)
    return rows


def read_html_dicts(data: bytes) -> list[dict[str, str]]:
    """Read the first HTML table into header-keyed rows."""
    soup = BeautifulSoup(data, "html.parser")
    table = soup.find("table")
    if not isinstance(table, Tag):
        return []
    grid = [_row_cells(tr) for tr in table.find_all("tr") if isinstance(tr, Tag)]
    return rows_to_dicts([cells for cells in grid if any(cells)])


def _row_cells(tr: Tag) -> list[str]:
    cells: list[str] = []
    for child in tr.children:
        if isinstance(child, Tag) and child.name in {"th", "td"}:
            cells.append(child.get_text(" ", strip=True))
    return cells


def rows_to_dicts(rows: list[list[str]]) -> list[dict[str, str]]:
    """Map data rows through a lower-cased header."""
    if not rows:
        return []
    header = [cell.strip().lower() for cell in rows[0]]
    parsed: list[dict[str, str]] = []
    for row in rows[1:]:
        item = _zip_row(header, row)
        if any(item.values()):
            parsed.append(item)
    return parsed


def _zip_row(header: list[str], row: list[str]) -> dict[str, str]:
    item: dict[str, str] = {}
    for index, key in enumerate(header):
        if key:
            item[key] = row[index].strip() if index < len(row) else ""
    return item


def read_table_dicts(data: bytes) -> list[dict[str, str]]:
    """Read xlsx, HTML, or CSV bytes into rows. No network."""
    if data[:2] == b"PK":
        return rows_to_dicts(read_xlsx_rows(data))
    if looks_like_html(data):
        return read_html_dicts(data)
    return read_csv_dicts(data)
