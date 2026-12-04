#!/usr/bin/env python3
"""Setup gate for the data pipeline (first command of `make setup`).

Checks that every file the data-processing pipeline is expected to produce
exists in data/processed/. Filenames and existence only - media and prose
output is re-generated lossily, so contents are never compared.

- If every expected file exists: do nothing, exit 0.
- Otherwise: report what is missing and run data/pipelines/run-pipeline.sh
  (which invokes `opencode run -f PROMPT.md`), exiting with its status.

Usage:
    python3 data/setup.py [--check-only]

Wiring: this script is meant to be the first command of the repo's
`make setup` target, e.g.:

    setup:
        python3 data/setup.py
        ...rest of setup...
"""
from __future__ import annotations

import argparse
import shutil
import subprocess
import sys
from pathlib import Path

DATA_DIR = Path(__file__).resolve().parent
PIPELINES_DIR = DATA_DIR / "pipelines"

# Exact filenames (relative to data/) the pipeline/agent work must produce.
EXPECTED_FILES: tuple[str, ...] = (
    # index / documentation
    "processed/README.md",
    # topic summaries
    "processed/topics/company-culture-and-brand.md",
    "processed/topics/company-wide-holiday.md",
    "processed/topics/management-development.md",
    "processed/topics/managers-summer-restart.md",
    "processed/topics/new-hire.md",
    "processed/topics/pre-christmas-team-meeting.md",
    "processed/topics/problem-and-conflict-resolution.md",
    "processed/topics/requirement-profile.md",
    "processed/topics/summer-team-workshop.md",
    "processed/topics/team-manual-workshop.md",
    "processed/topics/vacation.md",
    # transcripts
    "processed/transcripts/32_ON_1_059_en_transcript.txt",
    "processed/transcripts/README.md",
    # curated assets: infographics
    "processed/assets/infographics/vacation.png",
    "processed/assets/infographics/company-wide-holiday.png",
    "processed/assets/infographics/summer-team-workshop.png",
    "processed/assets/infographics/managers-summer-restart.png",
    "processed/assets/infographics/problem-and-conflict-resolution.png",
    "processed/assets/infographics/pre-christmas-team-meeting.png",
    # curated assets: photos
    "processed/assets/photos/skoda-ev-family-outdoor.jpg",
    "processed/assets/photos/skoda-ev-house-driveway.jpg",
    "processed/assets/photos/skoda-concept-ev-night.jpg",
    # curated assets: logos
    "processed/assets/logos/skoda-wordmark-black.svg",
    "processed/assets/logos/skoda-wordmark-black-stroke.svg",
    "processed/assets/logos/skoda-wordmark-white.svg",
    "processed/assets/logos/skoda-wordmark-grey-outline.svg",
    "processed/assets/logos/skoda-wordmark-mint.svg",
    "processed/assets/logos/skoda-wordmark-mint-stroke.svg",
    "processed/assets/logos/skoda-wordmark-dark-green.svg",
    # curated assets: device mockups
    "processed/assets/mockups/device-laptop-green-screen.png",
    "processed/assets/mockups/device-tablet-green-screen.png",
    "processed/assets/mockups/device-phone-green-screen.png",
    "processed/assets/mockups/device-phone-grey.png",
    "processed/assets/mockups/device-laptop-grey.png",
    "processed/assets/mockups/device-tablet-grey.png",
    "processed/assets/mockups/device-watch.png",
    # curated assets: misc
    "processed/assets/icon-ai.png",
    # curated assets: videos (+ posters) and audio
    "processed/assets/videos/shrnut-dovolen-cz.mp4",
    "processed/assets/videos/shrnut-dovolen-cz.jpg",
    "processed/assets/videos/rozvojovy-plan-skoda-academy-cz.mp4",
    "processed/assets/videos/rozvojovy-plan-skoda-academy-cz.jpg",
    "processed/assets/videos/karmel-wip-4.mp4",
    "processed/assets/videos/karmel-wip-4.jpg",
    "processed/assets/audio/32_ON_1_059_en.wav",
)


def missing_files() -> list[str]:
    return [f for f in EXPECTED_FILES if not (DATA_DIR / f).is_file()]


def run_pipeline() -> int:
    runner = PIPELINES_DIR / "run-pipeline.sh"
    if not runner.is_file():
        print(f"ERROR: pipeline runner not found: {runner}", file=sys.stderr)
        return 1
    bash = shutil.which("bash")
    if bash is None:
        print("ERROR: bash is required to run the pipeline but was not found", file=sys.stderr)
        return 1
    print(f"Running pipeline: bash {runner.name} (cwd: {PIPELINES_DIR})")
    print("This invokes the opencode agent and can take several minutes...\n")
    result = subprocess.run([bash, runner.name], cwd=PIPELINES_DIR)
    if result.returncode == 0:
        print("\nPipeline finished successfully.")
        still_missing = missing_files()
        if still_missing:
            print(f"WARNING: {len(still_missing)} expected file(s) still missing after the run:")
            for f in still_missing:
                print(f"  - {f}")
            return 1
        print(f"All {len(EXPECTED_FILES)} expected files are present.")
    else:
        print(f"\nPipeline exited with status {result.returncode}.", file=sys.stderr)
    return result.returncode


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--check-only", action="store_true",
                    help="report missing files without running the pipeline")
    args = ap.parse_args()

    missing = missing_files()
    if not missing:
        print(f"Data pipeline outputs present ({len(EXPECTED_FILES)}/{len(EXPECTED_FILES)} files) - nothing to do.")
        return 0

    print(f"Data pipeline outputs incomplete: {len(EXPECTED_FILES) - len(missing)}/{len(EXPECTED_FILES)} present.")
    print(f"{len(missing)} file(s) missing:")
    for f in missing:
        print(f"  - {f}")
    if args.check_only:
        return 1
    print()
    return run_pipeline()


if __name__ == "__main__":
    sys.exit(main())
