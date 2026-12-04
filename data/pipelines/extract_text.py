#!/usr/bin/env python3
"""Extract text from every docx/pptx/pdf/xlsx in data/raw.

Writes one <safe-stem>.txt per file plus an _index.json summary into the work
directory. This is the same logic that produced data/processed content
(slide-by-slide pptx text incl. speaker notes, docx paragraphs + tables,
pdf pages, xlsx sheets).

Usage:
    python3 extract_text.py [--raw DIR] [--out DIR]
"""
import argparse
import json
import os
import re
import zipfile
from pathlib import Path


def safe(name: str) -> str:
    """Filesystem-safe slug used consistently by all pipeline scripts."""
    return re.sub(r"[^A-Za-z0-9._-]+", "_", name).strip("_")


def docx_text(path: Path) -> str:
    from docx import Document

    d = Document(str(path))
    parts = []
    for p in d.paragraphs:
        t = p.text.strip()
        if t:
            style = p.style.name if p.style else ""
            m = re.match(r"Heading (\d)", style)
            parts.append(("#" * (int(m.group(1)) + 1) + " " + t) if m else t)
    for tbl in d.tables:
        for row in tbl.rows:
            cells = [c.text.strip().replace("\n", " / ") for c in row.cells]
            parts.append("| " + " | ".join(cells) + " |")
    return "\n\n".join(parts)


def pptx_text(path: Path) -> str:
    from pptx import Presentation

    prs = Presentation(str(path))
    slides = []
    for i, slide in enumerate(prs.slides, 1):
        lines = [f"## Slide {i}"]
        shapes = []

        def walk(shs):
            for sh in shs:
                try:
                    if int(sh.shape_type) == 6:  # group
                        walk(sh.shapes)
                        continue
                except Exception:
                    pass
                txt = ""
                try:
                    if sh.has_text_frame:
                        txt = sh.text_frame.text
                except Exception:
                    pass
                is_pic = False
                try:
                    img = sh.image  # raises for non-picture shapes
                    shapes.append(("IMAGE", img.filename or "image", sh.left, sh.top))
                    is_pic = True
                except Exception:
                    pass
                if not is_pic and txt.strip():
                    shapes.append(("TEXT", txt.strip(), sh.left, sh.top))
                if getattr(sh, "has_table", False):
                    for row in sh.table.rows:
                        cells = [c.text.strip() for c in row.cells]
                        shapes.append(("TEXT", "| " + " | ".join(cells) + " |", sh.left, sh.top))

        walk(slide.shapes)
        shapes.sort(key=lambda s: (s[2] or 0, s[3] or 0))  # rough top-to-bottom order
        body = [a if kind == "TEXT" else f"[IMAGE: {a}]" for kind, a, _, _ in shapes]
        notes = ""
        if slide.has_notes_slide and slide.notes_slide.notes_text_frame is not None:
            notes = slide.notes_slide.notes_text_frame.text.strip()
        if body:
            lines.append("\n".join(body))
        if notes:
            lines.append(f"[NOTES]: {notes}")
        slides.append("\n".join(lines))
    return "\n\n".join(slides)


def pdf_text(path: Path) -> str:
    from pypdf import PdfReader

    r = PdfReader(str(path))
    pages = []
    for i, pg in enumerate(r.pages, 1):
        t = (pg.extract_text() or "").strip()
        pages.append(f"## Page {i}\n{t}" if t else f"## Page {i}\n(no extractable text)")
    return "\n\n".join(pages)


def xlsx_text(path: Path) -> str:
    import openpyxl

    wb = openpyxl.load_workbook(str(path), data_only=True)
    out = []
    for ws in wb.worksheets:
        out.append(f"## Sheet: {ws.title} (dims {ws.dimensions})")
        for row in ws.iter_rows(values_only=True):
            vals = ["" if v is None else str(v) for v in row]
            if any(v.strip() for v in vals):
                out.append(" | ".join(vals))
    return "\n".join(out)


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    base = Path(__file__).resolve().parent.parent  # .../data
    ap.add_argument("--raw", type=Path, default=base / "raw")
    ap.add_argument("--out", type=Path, default=base / "pipelines/work/extract")
    args = ap.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)

    results = {}
    for f in sorted(args.raw.iterdir()):
        if f.name == ".gitkeep":
            continue
        ext = f.suffix.lower()
        try:
            if ext == ".docx":
                results[f.name] = {"type": "docx", "text": docx_text(f)}
            elif ext == ".pptx":
                results[f.name] = {"type": "pptx", "text": pptx_text(f)}
            elif ext == ".pdf":
                results[f.name] = {"type": "pdf", "text": pdf_text(f)}
            elif ext == ".xlsx":
                results[f.name] = {"type": "xlsx", "text": xlsx_text(f)}
            else:
                results[f.name] = {"type": ext.strip("."), "text": ""}
        except Exception as e:  # keep going; record the failure
            results[f.name] = {"type": ext.strip("."), "error": f"{type(e).__name__}: {e}"}

    index = {"results": {}, "text_files": []}
    for name, r in results.items():
        txt = r.get("text", "")
        index["results"][name] = {
            "type": r.get("type"),
            "text_chars": len(txt),
            **({"error": r["error"]} if "error" in r else {}),
        }
        if txt:
            p = args.out / (safe(Path(name).stem) + ".txt")
            p.write_text(txt, encoding="utf-8")
            index["text_files"].append(p.name)

    (args.out / "_index.json").write_text(
        json.dumps(index, indent=2, ensure_ascii=False), encoding="utf-8"
    )
    print(f"extracted {len(index['text_files'])} text files -> {args.out}")
    for name, r in index["results"].items():
        flag = f" ERROR {r['error']}" if "error" in r else ""
        print(f"  {r['text_chars']:>7} chars  {name}{flag}")


if __name__ == "__main__":
    main()
