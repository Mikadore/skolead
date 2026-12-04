#!/usr/bin/env python3
"""Extract embedded media (images) from the OOXML files in data/raw.

Maps each image to its slide (pptx) via the slide relationship files, then
deduplicates by MD5 so 168 media references collapse to the unique set.
Outputs go to the work directory (NOT directly to data/processed); the
curation step (build_assets.py) copies selected files with friendly names.

Usage:
    python3 extract_media.py [--raw DIR] [--out DIR] [--manifest FILE]
"""
import argparse
import hashlib
import json
import re
import zipfile
from pathlib import Path
from xml.etree import ElementTree as ET


def safe(name: str) -> str:
    return re.sub(r"[^A-Za-z0-9._-]+", "_", name).strip("_")


def slide_image_map(z: zipfile.ZipFile) -> dict[int, list[str]]:
    """slide number -> ordered list of media basenames referenced by that slide."""
    mapping: dict[int, list[str]] = {}
    rel = "{http://schemas.openxmlformats.org/package/2006/relationships}Relationship"
    rid_key = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}embed"
    blip_tag = "{http://schemas.openxmlformats.org/drawingml/2006/main}blip"
    slides = sorted(
        (n for n in z.namelist() if re.match(r"ppt/slides/_rels/slide\d+\.xml\.rels", n)),
        key=lambda n: int(re.search(r"(\d+)", n).group(1)),
    )
    for srel in slides:
        num = int(re.search(r"slide(\d+)", srel).group(1))
        rels = {rel.get("Id"): rel.get("Target") for rel in ET.fromstring(z.read(srel))}
        slide_xml_path = srel.replace("_rels/", "").replace(".rels", "")
        blips = []
        try:
            for blip in ET.fromstring(z.read(slide_xml_path)).iter(blip_tag):
                tgt = rels.get(blip.get(rid_key))
                if tgt:
                    blips.append(Path(tgt).name)
        except Exception:
            pass
        mapping[num] = blips
    return mapping


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    base = Path(__file__).resolve().parent.parent
    ap.add_argument("--raw", type=Path, default=base / "raw")
    ap.add_argument("--out", type=Path, default=base / "pipelines/work/assets_raw")
    ap.add_argument("--manifest", type=Path, default=base / "pipelines/work/media_manifest.json")
    args = ap.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    args.manifest.parent.mkdir(parents=True, exist_ok=True)

    manifest = []
    seen: dict[str, str] = {}  # md5 -> kept asset name
    for f in sorted(args.raw.iterdir()):
        if f.suffix.lower() not in (".pptx", ".docx"):
            continue
        prefix = safe(f.stem)
        with zipfile.ZipFile(f) as z:
            smap = slide_image_map(z) if f.suffix.lower() == ".pptx" else {}
            media = [
                n
                for n in z.namelist()
                if n.startswith(("word/media/", "ppt/media/"))
                and re.search(r"\.(png|jpe?g|gif|emf|wmf|svg)$", n, re.I)
            ]
            for n in sorted(media):
                data = z.read(n)
                h = hashlib.md5(data).hexdigest()
                base_name = Path(n).name
                stem, ext = Path(base_name).stem, Path(base_name).suffix.lower()
                if h in seen:
                    kept = seen[h]
                else:
                    if f.suffix.lower() == ".pptx":
                        slide_no = next((s for s, blips in smap.items() if base_name in blips), None)
                        label = (
                            f"{prefix}_s{slide_no:02d}_{stem}{ext}"
                            if slide_no
                            else f"{prefix}_shared_{stem}{ext}"
                        )
                    else:
                        label = f"{prefix}_{stem}{ext}"
                    dest = args.out / label
                    dest.write_bytes(data)
                    seen[h] = dest.name
                    kept = dest.name
                slide_no = next((s for s, blips in smap.items() if base_name in blips), None)
                manifest.append(
                    {
                        "source": f.name,
                        "media": n,
                        "asset": kept,
                        "slide": slide_no,
                        "bytes": len(data),
                        "md5": h,
                    }
                )

    args.manifest.write_text(json.dumps(manifest, indent=2, ensure_ascii=False))
    uniq = sorted({m["asset"] for m in manifest})
    print(f"media references: {len(manifest)}  unique assets: {len(uniq)}  -> {args.out}")
    print("\n".join(uniq))


if __name__ == "__main__":
    main()
