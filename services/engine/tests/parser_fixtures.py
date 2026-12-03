"""Build the 25 synthetic resume fixtures and their expected JSON sidecars."""

from __future__ import annotations

import json
from dataclasses import dataclass
from pathlib import Path

from docx import Document

ROOT = Path(__file__).resolve().parents[3] / "fixtures" / "resumes"
CATALOG = ROOT / "catalog.jsonl"
_DEFAULT = ("EXPERIENCE", "EDUCATION", "LANGUAGES", "SKILLS", "CERTIFICATIONS")
_HEADINGS = {
    "de_dach": ("BERUFSERFAHRUNG", "AUSBILDUNG", "SPRACHEN", "KENNTNISSE", "ZERTIFIZIERUNGEN"),
    "nl_eu": ("ERVARING", "OPLEIDING", "TALEN", "VAARDIGHEDEN", "CERTIFICERINGEN"),
}


@dataclass(frozen=True)
class Role:
    title: str
    employer: str
    dates: str
    summary: str


@dataclass(frozen=True)
class Edu:
    degree: str
    institution: str
    dates: str


@dataclass(frozen=True)
class Spec:
    id: str
    country: str
    kind: str
    layout: str
    name: str
    email: str
    location: str
    roles: tuple[Role, ...]
    education: tuple[Edu, ...]
    languages: tuple[tuple[str, str], ...]
    skills: tuple[str, ...]
    certs: tuple[str, ...]
    dob: str
    nationality: str
    marital_status: str
    photo: str
    arabic: str


def load_specs(path: Path | None = None) -> list[Spec]:
    catalog = path or CATALOG
    specs: list[Spec] = []
    for line in catalog.read_text(encoding="utf-8").splitlines():
        if line.strip():
            specs.append(_spec_from(json.loads(line)))
    return specs


def render_lines(spec: Spec) -> list[str]:
    exp, edu, lang, skills, certs = _HEADINGS.get(spec.country, _DEFAULT)
    lines = [spec.name, spec.location, spec.email]
    if spec.arabic:
        lines.append(spec.arabic)
    lines.append(exp)
    for role in spec.roles:
        lines.extend((role.title, role.employer, role.dates, role.summary, "---"))
    lines.append(edu)
    for item in spec.education:
        lines.extend((item.degree, item.institution, item.dates, "---"))
    lines.append(lang)
    lines.extend(f"{name} - {fluency}" for name, fluency in spec.languages)
    lines.append(skills)
    lines.extend(spec.skills)
    lines.append(certs)
    lines.extend(spec.certs)
    lines.extend(
        (
            f"DOB: {spec.dob}",
            f"NATIONALITY: {spec.nationality}",
            f"MARITAL_STATUS: {spec.marital_status}",
            f"PHOTO: {spec.photo}",
        )
    )
    return lines


def write_all(root: Path | None = None) -> None:
    dest = root or ROOT
    dest.mkdir(parents=True, exist_ok=True)
    for spec in load_specs():
        write_fixture(spec, dest)


def write_fixture(spec: Spec, root: Path) -> None:
    lines = render_lines(spec)
    filename = f"{spec.id}.{spec.kind}"
    target = root / filename
    if spec.layout == "scanned":
        target.write_bytes(build_pdf([[(72.0, 700.0, "SCAN ONLY")]]))
    elif spec.layout == "two_column":
        target.write_bytes(build_pdf([overlap_items()], font_size=16))
    elif spec.kind == "pdf":
        target.write_bytes(build_pdf(place_lines(lines)))
    else:
        write_docx(target, lines)
    if spec.layout != "single":
        sidecar = root / f"{filename}.docling.txt"
        sidecar.write_text("\n".join(lines) + "\n", encoding="utf-8")
    payload = expected_payload(spec, filename)
    (root / f"{spec.id}.expected.json").write_text(
        json.dumps(payload, indent=2) + "\n", encoding="utf-8"
    )


def expected_payload(spec: Spec, filename: str) -> dict[str, object]:
    experience = [
        {"employer": role.employer, "title": role.title, "dates": role.dates} for role in spec.roles
    ]
    education = [
        {"institution": item.institution, "degree": item.degree, "dates": item.dates}
        for item in spec.education
    ]
    return {
        "fixture_id": spec.id,
        "country_pack": spec.country,
        "filename": filename,
        "layout": spec.layout,
        "experience": experience,
        "education": education,
    }


def place_lines(lines: list[str]) -> list[list[tuple[float, float, str]]]:
    pages: list[list[tuple[float, float, str]]] = [[]]
    y = 750.0
    for line in lines:
        line.encode("latin-1")
        if y < 56:
            pages.append([])
            y = 750.0
        pages[-1].append((36.0, y, line))
        y -= 13.0
    return pages


def overlap_items() -> list[tuple[float, float, str]]:
    items: list[tuple[float, float, str]] = []
    y = 740.0
    for _ in range(6):
        items.append((36.0, y, "LEFTCOLUMNOVERLAPTEXT"))
        items.append((240.0, y - 16, "RIGHTCOLUMNOVERLAPOK"))
        y -= 40.0
    return items


def build_pdf(pages: list[list[tuple[float, float, str]]], *, font_size: int = 10) -> bytes:
    streams = [_stream(items, font_size) for items in pages]
    return _serialize(_pdf_objects(streams))


def write_docx(path: Path, lines: list[str]) -> None:
    document = Document()
    for line in lines:
        document.add_paragraph(line)
    document.save(str(path))


def _spec_from(raw: object) -> Spec:
    data = _as_dict(raw)
    return Spec(
        id=_str(data, "id"),
        country=_str(data, "country"),
        kind=_str(data, "kind"),
        layout=_str(data, "layout"),
        name=_str(data, "name"),
        email=_str(data, "email"),
        location=_str(data, "location"),
        roles=_roles(data["roles"]),
        education=_education(data["education"]),
        languages=_pairs(data["languages"]),
        skills=_strings(data["skills"]),
        certs=_strings(data["certs"]),
        dob=_str(data, "dob"),
        nationality=_str(data, "nationality"),
        marital_status=_str(data, "marital_status"),
        photo=_str(data, "photo"),
        arabic=_str(data, "arabic"),
    )


def _roles(value: object) -> tuple[Role, ...]:
    rows = _rows(value, 4, "role")
    return tuple(Role(row[0], row[1], row[2], row[3]) for row in rows)


def _education(value: object) -> tuple[Edu, ...]:
    rows = _rows(value, 3, "education")
    return tuple(Edu(row[0], row[1], row[2]) for row in rows)


def _pairs(value: object) -> tuple[tuple[str, str], ...]:
    rows = _rows(value, 2, "language")
    return tuple((row[0], row[1]) for row in rows)


def _strings(value: object) -> tuple[str, ...]:
    if not isinstance(value, list) or not all(isinstance(item, str) for item in value):
        raise ValueError("expected a list of strings")
    return tuple(str(item) for item in value)


def _rows(value: object, width: int, label: str) -> list[list[str]]:
    if not isinstance(value, list):
        raise ValueError(label)
    rows: list[list[str]] = []
    for item in value:
        if not isinstance(item, list) or len(item) != width:
            raise ValueError(label)
        cells = [cell for cell in item if isinstance(cell, str)]
        if len(cells) != width:
            raise ValueError(label)
        rows.append(cells)
    return rows


def _as_dict(value: object) -> dict[str, object]:
    if not isinstance(value, dict):
        raise ValueError("catalog row must be an object")
    return {str(key): item for key, item in value.items()}


def _str(data: dict[str, object], key: str) -> str:
    value = data[key]
    if not isinstance(value, str):
        raise ValueError(key)
    return value


def _stream(items: list[tuple[float, float, str]], size: int) -> bytes:
    rows = ["BT", f"/F1 {size} Tf"]
    for x, y, text in items:
        safe = text.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")
        rows.append(f"1 0 0 1 {x:.2f} {y:.2f} Tm ({safe}) Tj")
    rows.append("ET")
    return "\n".join(rows).encode("latin-1")


def _pdf_objects(streams: list[bytes]) -> dict[int, bytes]:
    page_ids = [4 + 2 * index for index in range(len(streams))]
    content_ids = [5 + 2 * index for index in range(len(streams))]
    kids = " ".join(f"{pid} 0 R" for pid in page_ids)
    objects: dict[int, bytes] = {
        1: b"<< /Type /Catalog /Pages 2 0 R >>",
        2: f"<< /Type /Pages /Count {len(streams)} /Kids [{kids}] >>".encode(),
        3: b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    }
    for index, stream in enumerate(streams):
        content_id = content_ids[index]
        page = (
            "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] "
            f"/Contents {content_id} 0 R /Resources << /Font << /F1 3 0 R >> >> >>"
        )
        objects[page_ids[index]] = page.encode()
        prefix = b"<< /Length " + str(len(stream)).encode() + b" >>\nstream\n"
        objects[content_ids[index]] = prefix + stream + b"\nendstream"
    return objects


def _serialize(objects: dict[int, bytes]) -> bytes:
    max_id = max(objects)
    out = bytearray(b"%PDF-1.4\n")
    offsets = [0] * (max_id + 1)
    for obj_id in range(1, max_id + 1):
        offsets[obj_id] = len(out)
        out.extend(f"{obj_id} 0 obj\n".encode() + objects[obj_id] + b"\nendobj\n")
    xref = len(out)
    out.extend(f"xref\n0 {max_id + 1}\n".encode() + b"0000000000 65535 f \n")
    for obj_id in range(1, max_id + 1):
        out.extend(f"{offsets[obj_id]:010d} 00000 n \n".encode())
    trailer = f"trailer << /Size {max_id + 1} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF\n"
    out.extend(trailer.encode())
    return bytes(out)


def main() -> None:
    write_all()


if __name__ == "__main__":
    main()
