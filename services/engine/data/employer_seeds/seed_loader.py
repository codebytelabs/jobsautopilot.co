"""CSV loader for tracked employer board seeds."""

from __future__ import annotations

import csv
from collections.abc import Mapping, Sequence
from pathlib import Path

from app.ingestion.ats.models import EmployerSeed

CSV_COLUMNS: tuple[str, ...] = (
    "brand_name",
    "normalized_name",
    "domain",
    "hq_country",
    "ats_type",
    "ats_slug",
)


def default_seed_path() -> Path:
    """Path of the committed starter sample."""
    return Path(__file__).resolve().parent / "initial_slugs.csv"


def load_initial_seeds() -> list[EmployerSeed]:
    """Load the committed starter sample."""
    return load_employer_seeds(default_seed_path())


def load_employer_seeds(path: Path) -> list[EmployerSeed]:
    """Parse a CSV with the tracked employer seed columns."""
    with path.open(newline="", encoding="utf-8") as handle:
        reader = csv.DictReader(handle)
        _require_columns(reader.fieldnames)
        return [_seed_row(row) for row in reader]


def _require_columns(fieldnames: Sequence[str] | None) -> None:
    if fieldnames is None or tuple(fieldnames) != CSV_COLUMNS:
        raise ValueError("unexpected employer seed columns")


def _seed_row(row: Mapping[str, str | None]) -> EmployerSeed:
    payload = {column: (row.get(column) or "").strip() for column in CSV_COLUMNS}
    return EmployerSeed.model_validate(payload)
