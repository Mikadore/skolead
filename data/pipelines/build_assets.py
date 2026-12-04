#!/usr/bin/env python3
"""Curate data/processed/assets from data/raw + the extract_media.py output.

Produces the friendly-named asset tree consumed by the web app:
infographics/, photos/, logos/, mockups/, videos/ (+ .jpg posters), audio/,
icon-ai.png. Files already in the target are overwritten only when content
differs (idempotent re-runs).

Usage:
    python3 build_assets.py [--raw DIR] [--media-dir DIR] [--manifest FILE]
                            [--target DIR] [--skip-large]
"""
import argparse
import filecmp
import json
import shutil
import subprocess
from pathlib import Path

# asset path (under target) -> (kind, source selector)
#   kind "raw":    copy from data/raw by exact filename
#   kind "media":  find in the extract_media output via manifest lookup
CURATED: dict[str, tuple[str, str]] = {
    # --- CZ one-page summary infographics ---
    "infographics/vacation.png": ("raw", "Shrnutí - dovolená.png"),
    "infographics/company-wide-holiday.png": ("raw", "Shrnutí - hromadná dovolená.png"),
    "infographics/summer-team-workshop.png": ("raw", "Shrnutí - letní týmový WS.png"),
    "infographics/managers-summer-restart.png": ("raw", "Shrnutí - manažerský letní restart.png"),
    "infographics/problem-and-conflict-resolution.png": (
        "raw", "Shrnutí - řešení problémů a konfliktů v týmu.png"),
    # only exists embedded in a pptx deck (single tall image, 4 cropped slides)
    "infographics/pre-christmas-team-meeting.png": (
        "media", "Shrnutí - předvánoční setkání.pptx|ppt/media/image1.png"),
    # --- Škoda car photos from the shared deck template ---
    "photos/skoda-ev-family-outdoor.jpg": (
        "media", "Onboarding - WS team manual.pptx|ppt/media/image4.jpg"),
    "photos/skoda-ev-house-driveway.jpg": (
        "media", "Onboarding - WS team manual.pptx|ppt/media/image5.jpg"),
    "photos/skoda-concept-ev-night.jpg": (
        "media", "Onboarding - WS team manual.pptx|ppt/media/image6.jpg"),
    # --- ŠKODA wordmark variants (single-path SVGs) ---
    "logos/skoda-wordmark-black.svg": (
        "media", "Onboarding - WS team manual.pptx|ppt/media/image1.svg"),
    "logos/skoda-wordmark-black-stroke.svg": (
        "media", "Onboarding - WS team manual.pptx|ppt/media/image13.svg"),
    "logos/skoda-wordmark-white.svg": (
        "media", "Onboarding - WS team manual.pptx|ppt/media/image14.svg"),
    "logos/skoda-wordmark-grey-outline.svg": (
        "media", "Onboarding - WS team manual.pptx|ppt/media/image15.svg"),
    "logos/skoda-wordmark-mint.svg": (
        "media", "Onboarding - WS team manual.pptx|ppt/media/image3.svg"),
    "logos/skoda-wordmark-mint-stroke.svg": (
        "media", "Onboarding - WS team manual.pptx|ppt/media/image7.svg"),
    "logos/skoda-wordmark-dark-green.svg": (
        "media", "Onboarding - WS team manual.pptx|ppt/media/image9.svg"),
    # --- device mockups for UI placeholders ---
    "mockups/device-laptop-green-screen.png": (
        "media", "Onboarding - WS team manual.pptx|ppt/media/image10.png"),
    "mockups/device-tablet-green-screen.png": (
        "media", "Onboarding - WS team manual.pptx|ppt/media/image11.png"),
    "mockups/device-watch.png": (
        "media", "Onboarding - WS team manual.pptx|ppt/media/image12.png"),
    "mockups/device-phone-green-screen.png": (
        "media", "Onboarding - WS team manual.pptx|ppt/media/image8.png"),
    "mockups/device-phone-grey.png": (
        "media", "Onboarding - WS team manual.pptx|ppt/media/image16.png"),
    "mockups/device-laptop-grey.png": (
        "media", "Onboarding - WS team manual.pptx|ppt/media/image17.png"),
    "mockups/device-tablet-grey.png": (
        "media", "Onboarding - WS team manual.pptx|ppt/media/image18.png"),
    # --- misc ---
    "icon-ai.png": ("media", "Onboarding - vacation.pptx|ppt/media/image19.png"),
    # --- large media (skipped with --skip-large) ---
    "videos/shrnut-dovolen-cz.mp4": ("raw", "Shrnut Dovolen.mp4"),
    "videos/rozvojovy-plan-skoda-academy-cz.mp4": (
        "raw", "Rozvojový plán Škoda Academy CZ.mp4"),
    "videos/karmel-wip-4.mp4": ("raw", "karmel wip 4.mp4"),
    "audio/32_ON_1_059_en.wav": ("raw", "32_ON_1_059_en.wav"),
}

VIDEO_POSTERS = {  # video asset -> poster jpg + poster timestamp (s)
    "videos/shrnut-dovolen-cz.mp4": 2,
    "videos/rozvojovy-plan-skoda-academy-cz.mp4": 2,
    "videos/karmel-wip-4.mp4": 2,
}


def build_manifest_index(manifest_path: Path) -> dict[tuple[str, str], str]:
    """(source file, media path) -> extracted asset filename."""
    entries = json.loads(manifest_path.read_text())
    return {(e["source"], e["media"]): e["asset"] for e in entries}


def copy_if_changed(src: Path, dest: Path) -> str:
    dest.parent.mkdir(parents=True, exist_ok=True)
    if dest.exists() and filecmp.cmp(src, dest, shallow=False):
        return "unchanged"
    shutil.copy2(src, dest)
    return "copied"


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    base = Path(__file__).resolve().parent.parent
    ap.add_argument("--raw", type=Path, default=base / "raw")
    ap.add_argument("--media-dir", type=Path, default=base / "pipelines/work/assets_raw")
    ap.add_argument("--manifest", type=Path, default=base / "pipelines/work/media_manifest.json")
    ap.add_argument("--target", type=Path, default=base / "processed/assets")
    ap.add_argument("--skip-large", action="store_true",
                    help="skip video/audio copies (for quick validation runs)")
    args = ap.parse_args()

    index = build_manifest_index(args.manifest)
    counts = {"copied": 0, "unchanged": 0, "skipped": 0, "missing": 0}
    for rel, (kind, sel) in CURATED.items():
        dest = args.target / rel
        if args.skip_large and rel.startswith(("videos/", "audio/")):
            counts["skipped"] += 1
            continue
        if kind == "raw":
            src = args.raw / sel
        else:
            src_file = index.get(tuple(sel.split("|", 1)))
            src = args.media_dir / src_file if src_file else None
        if src is None or not src.exists():
            print(f"MISSING source for {rel}: {src}")
            counts["missing"] += 1
            continue
        status = copy_if_changed(src, dest)
        counts[status] += 1

        if rel in VIDEO_POSTERS:
            poster = dest.with_suffix(".jpg")
            if not poster.exists():
                subprocess.run(
                    ["ffmpeg", "-v", "error", "-y", "-ss", str(VIDEO_POSTERS[rel]),
                     "-i", str(dest), "-frames:v", "1", str(poster)],
                    check=True,
                )
                counts["copied"] += 1

    print(f"assets -> {args.target}  {counts}")
    if counts["missing"]:
        raise SystemExit(f"{counts['missing']} sources missing; see log above")


if __name__ == "__main__":
    main()
