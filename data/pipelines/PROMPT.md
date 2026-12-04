# PROMPT — reproduce the data/raw → data/processed pipeline

You are processing the raw hackathon data in `data/raw/` into the app-ready
content in `data/processed/`, exactly as documented in `data/pipelines/README.md`.
Work ONLY inside the `data/` folder. Never modify anything outside it. Never
commit to git. Keep the `.gitkeep` placeholders. Keep `data/raw/` byte-identical.

The helper scripts in `data/pipelines/` already implement every deterministic
step; run them instead of re-implementing, then do the LLM-only parts
(summarising, structuring, visual reading, verification) yourself.

## Step 0 — Environment

- Python 3.11+ (tested on 3.14.8), plus: `pip3 install -r data/pipelines/requirements.txt`
- ffmpeg/ffprobe (8.x), ImageMagick 7 (`magick`, `compare`, `montage`), poppler-utils (`pdfimages`)
- Do NOT install LibreOffice; the single .emf file is intentionally left unconverted.

## Step 1 — Index and de-duplicate

1. List all files in `data/raw/` with sizes. There are 47 data files plus `.gitkeep`.
2. MD5-checksum every file. Exactly four duplicate pairs exist (identical hashes) —
   record them and process each content once:
   - `Commentary - vacation (1).docx` = `Commentary - vacation.docx`
   - `Commentary - WS team manual (1).docx` = `Commentary - WS team manual.docx`
   - `Personální rozvoj do managementu_informace v kostce_final_new (1).pdf` = `Personální rozvoj do managementu_informace v kostce_final_new.pdf`
   - `Shrnut Dovolen (1).mp4` = `Shrnut Dovolen.mp4`
3. Note (no action needed): the `Shrnutí - hromadná dovolená.png` and
   `Shrnutí - letní týmový WS.png` are byte-identical to the image embedded in
   the corresponding `Shrnutí - *.pptx`; `Shrnutí - manažerský letní restart.png`
   and `Shrnutí - řešení problémů…png` are pixel-identical (RMSE 0) to theirs.
   The four `Shrnutí - *.pptx` decks each embed ONE tall image shown across
   4 cropped slides.

## Step 2 — Extract text

```
python3 data/pipelines/extract_text.py
```

- Writes `data/pipelines/work/extract/<slug>.txt` per document + `_index.json`.
- Check the output: docx files are ~2k-char narration scripts; the five
  `Shrnutí - *.pptx` contain only ~122 chars + one `[IMAGE: image.png]` per
  slide (they are image-wrapper decks); `Company_Culture_EN_CZ.pdf` yields ~38
  chars (image-only PDF — its content is recovered visually in Step 5);
  `Můj požadavkový profil - sebehodnocení_CZ_2025.xlsx` yields ~27k chars over
  7 sheets.

## Step 3 — Extract media

```
python3 data/pipelines/extract_media.py
```

- Writes unique images to `data/pipelines/work/assets_raw/` (deduplicated by
  MD5: 168 references → 24 unique assets) and `media_manifest.json` mapping
  source deck + media path → asset name.

## Step 4 — Transcribe the audio

```
python3 data/pipelines/transcribe_audio.py
```

- Transcribes `raw/32_ON_1_059_en.wav` (20:10, English) with faster-whisper
  `base`, int8, CPU, VAD on (~3 min). Output: timestamped
  `[s --> s] text` lines in `data/pipelines/work/transcripts/`.
- The transcript is a two-voice podcast analysing Škoda Auto standard
  ON.1.059 (occupational health & safety, 01/2025 update). Known ASR garbles
  to normalise in the summary (see `transcripts/README.md` in the target).

## Step 5 — Build app assets

```
python3 data/pipelines/build_assets.py
```

- Creates `data/processed/assets/` with friendly names:
  `infographics/` (6 PNGs; pre-christmas comes from the pptx-embedded image),
  `photos/` (3 car JPGs from the shared deck template), `logos/`
  (7 ŠKODA wordmark SVG variants: black, black-stroke, white, grey-outline,
  mint #78FAAE, mint-stroke, dark-green #0E3A2F), `mockups/`
  (7 device PNGs), `icon-ai.png`, `videos/` (3 mp4 + ffmpeg-generated .jpg
  posters) and `audio/` (the WAV). Re-runs copy only when content differs.
- Content identification of the photos/mockups/logos is visual: confirm with
  a montage sheet (`bash data/pipelines/visual_checks.sh`) before relying on
  the mapping in `build_assets.py`.

## Step 6 — Visual verification (LLM steps)

Run `bash data/pipelines/visual_checks.sh`, then READ the generated artefacts
(`work/sheets/*.png`, `work/culture_pdf/*.png`, `work/keyframes/*.png`) and:

1. Identify each video: `Shrnut Dovolen.mp4` = CZ narrated vacation summary
   (2:34, presenter + sign-language interpreter, walks through the 3
   infographic sections); `Rozvojový plán Škoda Academy CZ.mp4` = CZ
   screencast (7:18) of the Škoda Academy development-plan tool („Kdo jsem a co
   chci" worksheet, Moje vize, 70-20-10 plans, harmonogram, MyView access);
   `karmel wip 4.mp4` = Škoda Academy interview/brand footage (2:17, WIP edit).
2. Read the image-only `Company_Culture_EN_CZ.pdf` pages: EN "Excellence with
   Joy" + CZ „Jedinečnost, která nás baví", 4 dimensions (Me & Customer,
   Colleagues, Company, Environment), 3 culture values.
3. Read each summary infographic and transcribe its section headings and
   bullet text EXACTLY (do not paraphrase CZ wording; mark source typos with
   [sic] only when verified by a zoomed crop).
4. Confirm the RMSE checks print `0 (0)` for all four raw-PNG vs embedded
   pairs.

## Step 7 — Author `data/processed/` content

Create/refresh these Markdown files (overwrite your own outputs; do not delete
anything else; keep `processed/.gitkeep`):

1. `processed/README.md` — index with: production method summary; the 4
   duplicate pairs; a file-inventory table mapping EVERY one of the 47 raw
   files to a topic page (mark duplicates); an assets table; links to all
   topic pages and transcripts; a note that the 8 onboarding topics form the
   "Onboarding for new direct supervisors" series; note the unconvertible EMF;
   include the phrase "the rubber duck has approved this message" once.
2. `processed/topics/vacation.md` — EN+CZ content of `Commentary - vacation`,
   `Onboarding - vacation.pptx`, `Shrnutí - dovolená.png`, `Shrnut Dovolen.mp4`:
   entitlement (4 weeks statutory / 5 weeks Škoda Collective Agreement, in
   hours), full days, individually schedulable 6/5 of weekly hours (≈6 days),
   14 consecutive days once per year, January planning in eAbsence
   (eNepřítomnost), Foreman plans blue-collar dates, manager approves by end of
   January and forwards to Trade Unions, ON.1.020 / ŠKODA Space references,
   manager vs employee roles, special situations.
3. `processed/topics/company-wide-holiday.md` — 14-consecutive-days rule
   (written-exception), KOVO Union agreement, end-of-Q1 capacity checks (HR
   systems, leave balances), on-call duty, external contractor approvals,
   pre-shutdown checklist (5S clean desk, handover, out-of-office/deputy),
   post-return ramp-up (first 2–3 days, morning check-in, review of incidents).
4. `processed/topics/new-hire.md` — strategic need vs fastest hire; internal
   sources priority (rotation, trainee programme, Škoda Vocational School
   graduates) vs external (agency workers VD, interns, market); requisition in
   SAP SuccessFactors; discuss with line manager + HRBP/Recruitment;
   requisition contents; selection cautions (realistic expectations, predefined
   criteria, references, behavioural questions); pointer to the onboarding
   topic.
5. `processed/topics/pre-christmas-team-meeting.md` — year-end closure ritual,
   personalised recognition (one concrete thing per team member, no generic
   thanks), informal atmosphere, timing (turn of Nov/Dec), format options with
   or without budget, record big topics for after the holidays. This topic has
   BOTH EN and CZ narration plus the pptx-only infographic (exact CZ wording:
   sections 01 Proč setkání uspořádat?, 02 Kdy a jak setkání připravit?,
   03 Nejdůležitější je konkrétní poděkování).
6. `processed/topics/problem-and-conflict-resolution.md` — problem vs conflict
   definitions, 4 steps (Pojmenovat situaci → Hledat příčinu → Dohodnout plán →
   Určit prioritu), conflict-interview principles, foreman vs team coordinator
   roles.
7. `processed/topics/summer-team-workshop.md` — H1/H2 mid-year restart, 3-month
   preparation lead, budget/venue/topics/moderator role, SE/2 support, 48-hour
   visual summary, action plan with owners and deadlines, monthly check-ins,
   feedback to line manager.
8. `processed/topics/team-manual-workshop.md` — personal one-page "user manual",
   5–7 questions (working mode, communication channels, feedback preferences,
   frustrations, misunderstandings, how to help), manager fills theirs first,
   ≥1 week prep, agenda (15/60/30/15 min, pairs "speed dating" for >6 people),
   outputs (shared library, onboarding tool, conflict resolution, annual
   update). EN + CZ decks and narrations exist.
9. `processed/topics/managers-summer-restart.md` — burnout prevention solo
   off-site day; ≥1 month booking, deputy, digital detox, location away from
   home/office; three-phase day (morning reset, post-lunch role audit in a
   paper notebook, afternoon personal development; pick ONE leadership skill
   for H2); outputs (3 key changes visible on a card, share at next 1:1,
   schedule winter restart).
10. `processed/topics/company-culture-and-brand.md` — mission "We will help
    the world live smarter" / „Pomůžeme světu žít chytřeji", brand values
    (Human/Simplifying/Surprising + CZ), "Excellence with Joy" culture page
    (4 dimensions, 3 culture values EN+CZ), Human Touch (brand vision "The
    bold companion to explore the world", SIMPLIFYING/SURPRISING/HUMAN
    commitments), HT behavioural model (built from CMX survey comments, four
    maturity stages, is/is-not list, WILLING/SKILLED/ABLE embedding, CMX
    index), the three behaviour families with their 3 micro-behaviours and
    four stages each, and the `karmel wip 4.mp4` footage description.
11. `processed/topics/requirement-profile.md` — the ten competencies with
    EN we-claims (Be a pioneer, Excite customers, Perform together, Live
    passion, Handle complexity, Act as an owner, Live integrity and
    compliance, Grow personally, Empower teams, Think ahead) and the CZ
    equivalents from the development PDF; the self-assessment workbook
    structure (7 sheets, 1–5 items with reverse-scored FALSCH items,
    strengths vs development potentials output, Degreed/Kariérní mapa/SE/1
    pointers, self-reflection-only disclaimer).
12. `processed/topics/management-development.md` — both tracks: Vedení v
    tarifu (Předvýběr 1 day → Screening Day Leadership 2 days → Leadership
    Check ≥6 months → confirmation; pull principle; Praktický Leadership) and
    Cesta do managementu (Potenciál pro management → Předvýběr 3–6 months →
    Screening Day Management → Management Check ≥6 months → Povolání;
    minimum standards table: above-average performance, English B2, grade
    min. B, bachelor's, 3 years experience, 1 year in company, MAG "v";
    Předvýběr tools 360°/Situace/Úkol/Interview; SDM variants, retry rules;
    MAP modules 1–2 and Praktický Leadership requirements; Management Check
    rater groups; the "Petra" worked example), plus the development-plan
    video description.
13. `processed/transcripts/32_ON_1_059_en_transcript.txt` — copy the Step 4
    output here verbatim.
14. `processed/transcripts/README.md` — what the audio is, how it was
    transcribed, the 7 key points of the podcast (governance SG/PSU; PKBPE /
    ZKBPE / EKBPE committees; training matrix incl. under-25s every 6 months
    and translators for foreign agency workers; the ZBP safety notebook and
    retention class S7; four control levels with union-approved January audit
    schedule; KOVO union watchdog powers; right of refusal, ban on
    risk-incentivising pay, alcohol/drugs ban, collective-over-individual
    protection, pregnant/nursing rest spaces, residual risks), plus ASR
    noise-correction notes (Akota Auto→Škoda Auto, OnN101.059→ON.1.059,
    Zopiznik…→ZBP zápisník bezpečnosti a pořádku, Audborg K.O.V.O.→Odbory
    KOVO, UCODA→Škoda Production System, under-come-5→under-25).

Every topic page follows the same structure: H1 title (EN (CZ)), the series
metadata line, `## Summary`, `## Key facts`, (where applicable)
`## Slide-by-slide (EN deck + commentary)`, `## Language variants & media`
(table of raw files → processed assets), the exact-CZ infographic wording
where one exists, and `## Suggested app use`.

## Step 8 — Final verification

1. Every one of the 47 raw filenames appears verbatim in
   `data/processed/README.md` (script-check it).
2. All internal Markdown links in `processed/` resolve to existing files.
3. Every asset referenced by a topic page exists under `processed/assets/`.
4. `data/raw/` is unchanged (checksum spot-check).
5. Report: files processed, duplicates removed, assets produced, anything
   that could not be processed (EMF) and why.
