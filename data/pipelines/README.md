# data/pipelines — reproducible data processing

This directory documents and reproduces the processing that turned the 47 raw
hackathon files in `data/raw/` into the app-ready content in `data/processed/`
(topic summaries, curated assets, transcripts). Everything here lives inside
`data/`; nothing outside `data/` is read or modified by the pipeline.

## Layout

| File                  | Purpose                                                                                                                                                  |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `../setup.py`         | Setup gate (first command of `make setup`): checks that every expected output file exists; if not, reports the missing files and runs `run-pipeline.sh`. |
| `PROMPT.md`           | The complete, self-contained instruction set for the processing task (the "recipe").                                                                     |
| `run-pipeline.sh`     | Convenience wrapper: runs `opencode run -f PROMPT.md` from this directory.                                                                               |
| `extract_text.py`     | Extracts text from every docx/pptx/pdf/xlsx into `work/extract/` (+ `_index.json`).                                                                      |
| `extract_media.py`    | Extracts embedded images from OOXML packages, maps them to slides, dedupes by MD5 → `work/assets_raw/` + `media_manifest.json`.                          |
| `transcribe_audio.py` | ffmpeg-decodes + transcribes `raw/32_ON_1_059_en.wav` with faster-whisper → `work/transcripts/`.                                                         |
| `build_assets.py`     | Curates `data/processed/assets/` (infographics, photos, logos, mockups, icon, videos + posters, audio) using the manifest; idempotent.                   |
| `visual_checks.sh`    | Regenerates the review artefacts: ffprobe metadata, keyframes, contact sheets, PDF rasterisation, RMSE identity checks.                                  |
| `requirements.txt`    | Python dependencies (tested versions).                                                                                                                   |
| `work/`               | Disposable intermediate output (created at runtime; safe to delete).                                                                                     |

## Two ways to run

### 0. The setup gate

`make setup` should run `data/setup.py` first. It contains the list of all 45
expected output files (filenames + existence only — media and prose are
regenerated lossily, so no hashes are compared):

- everything present → prints "nothing to do", exits 0, setup continues;
- anything missing → lists the missing files and runs `bash run-pipeline.sh`
  (the opencode agent re-creates them), exiting with its status. If the agent
  reports success but files are still missing, it warns and exits 1 so
  `make setup` fails loudly.

`python3 data/setup.py --check-only` reports without running the pipeline.

### 1. Agent-driven (as originally done)

```sh
cd data/pipelines
bash run-pipeline.sh          # = opencode run -f PROMPT.md
```

`opencode run -f PROMPT.md` hands the full recipe to the agent, which runs the
scripts, performs the visual/reading steps (identifying images, transcribing
infographic wording verbatim, summarising topics) and writes
`data/processed/`. Extra arguments are passed through to `opencode run`.

### 2. Manual, script by script

```sh
pip3 install -r data/pipelines/requirements.txt

python3 data/pipelines/extract_text.py       # text from docx/pptx/pdf/xlsx
python3 data/pipelines/extract_media.py      # unique embedded images + manifest
python3 data/pipelines/transcribe_audio.py   # WAV -> timestamped transcript (~3 min CPU)
python3 data/pipelines/build_assets.py       # curated data/processed/assets/

bash data/pipelines/visual_checks.sh         # metadata, keyframes, sheets, RMSE checks
```

The Markdown authoring in `data/processed/` (README, 11 topic pages, transcript
notes) is the LLM-only part — see PROMPT.md Step 7 for the exact required
content and structure of every file.

## Tools used (and why)

| Tool                                        | Used for                                                                                                 |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| python-docx 1.2.0, python-pptx 1.0.2        | docx narration scripts; pptx slide text, tables, notes, media                                            |
| pypdf 7.2.0                                 | PDF text (page by page)                                                                                  |
| openpyxl 3.1.5                              | the 7-sheet self-assessment xlsx                                                                         |
| faster-whisper 1.2.1 (base, int8, CPU, VAD) | 20-min EN podcast WAV → 564 timestamped segments                                                         |
| numpy 2.5.5                                 | feeding decoded PCM samples to faster-whisper (see note below)                                           |
| ffmpeg 8.1                                  | audio decode (16 kHz mono), video metadata (ffprobe), keyframes, video posters                           |
| ImageMagick 7.1.2                           | contact sheets (montage), zoomed crops for reading infographics, `compare -metric RMSE` duplicate checks |
| poppler-utils (pdfimages)                   | rasterising the image-only `Company_Culture_EN_CZ.pdf`                                                   |
| opencode CLI 2.0.29                         | agent-driven re-runs via `run-pipeline.sh`                                                               |

Python 3.14 note: faster-whisper's bundled PyAV (19.0.2) is incompatible with
`transcribe(path)` on this interpreter, so `transcribe_audio.py` decodes the
WAV with ffmpeg first and passes a numpy float32 array instead.

## Fidelity notes

- The scripts are the same code that produced the current `data/processed/`
  content (extracted from the session's working scripts, parametrised with
  `--raw/--out/--target` flags and verified by re-run).
- Re-running `extract_text.py`/`extract_media.py` reproduces the intermediate
  text/media byte-for-byte; `build_assets.py` overwrites `data/processed/assets`
  only when content differs.
- `work/` is disposable and regenerable; `data/processed/assets/videos` +
  `assets/audio` are ~150 MB of copied raw media — don't commit them.
- Non-deterministic parts (what an agent _reads_ out of images and how it
  summarises) are pinned down by PROMPT.md Steps 6–7, including the exact
  expected headings, the ASR-noise corrections, and the verification checklist.

## Known limitations

- `Onboarding - WS team manual` embeds one `image2.emf`; EMF needs LibreOffice,
  which this environment doesn't have. It is the same ŠKODA wordmark as the
  SVG variants, so nothing is lost.
- The WAV transcript comes from a `base`-size model: proper nouns are garbled
  in the raw transcript and corrected in `transcripts/README.md`.
- `karmel wip 4.mp4` is a work-in-progress edit ("wip 4") — usable as brand
  footage, not a finished asset.
- Two infographics contain typos in the original artwork (e.g. "KAPACITY A
  NÁROK"); topic pages quote them verbatim.
