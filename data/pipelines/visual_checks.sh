#!/usr/bin/env bash
# Visual / metadata verification steps used while processing data/raw.
# Produces review artefacts in data/pipelines/work/ for an agent (or human)
# to look at. Non-interactive image *understanding* is done by the agent
# reading the generated sheets; this script only renders them.
#
# Usage: bash visual_checks.sh
set -euo pipefail
BASE="$(cd "$(dirname "$0")/.." && pwd)"   # .../data
RAW="$BASE/raw"
WORK="$BASE/pipelines/work"
mkdir -p "$WORK"/{keyframes,culture_pdf,sheets}

echo "== media metadata (ffprobe) =="
for f in "$RAW"/*.mp4 "$RAW"/*.wav; do
  [ -e "$f" ] || continue
  echo "-- $(basename "$f")"
  ffprobe -v error -show_entries format=duration,size:stream=codec_type,codec_name,width,height \
    -of default=noprint_wrappers=1 "$f" | head -8
done

echo "== rasterize image-only PDFs (pdfimages) =="
pdfimages -all "$RAW/Company_Culture_EN_CZ.pdf" "$WORK/culture_pdf/pg" 2>/dev/null || true
ls "$WORK/culture_pdf" || true

echo "== video keyframes (1 frame per ~15-30s) =="
ffmpeg -v error -i "$RAW/karmel wip 4.mp4" \
  -vf "select='eq(n\,0)+isnan(prev_selected_t)+gte(t-prev_selected_t\,15)'" \
  -vsync vfr -frames:v 12 "$WORK/keyframes/karmel_%02d.png" -n || true
ffmpeg -v error -i "$RAW/Shrnut Dovolen.mp4" \
  -vf "select='eq(n\,0)+isnan(prev_selected_t)+gte(t-prev_selected_t\,20)'" \
  -vsync vfr -frames:v 10 "$WORK/keyframes/dovolen_%02d.png" -n || true
ffmpeg -v error -i "$RAW/Rozvojový plán Škoda Academy CZ.mp4" \
  -vf "select='eq(n\,0)+isnan(prev_selected_t)+gte(t-prev_selected_t\,30)'" \
  -vsync vfr -frames:v 16 "$WORK/keyframes/academy_%02d.png" -n || true

echo "== contact sheets for review (ImageMagick montage) =="
magick montage -label '%f' -tile 3x -geometry 400x225+4+4 "$WORK"/keyframes/karmel_*.png \
  "$WORK/sheets/keyframes_karmel.png" || true
magick montage -label '%f' -tile 4x -geometry 320x180+4+4 "$WORK"/keyframes/dovolen_*.png \
  "$WORK/sheets/keyframes_dovolen.png" || true
magick montage -label '%f' -tile 4x -geometry 320x180+4+4 "$WORK"/keyframes/academy_*.png \
  "$WORK/sheets/keyframes_academy.png" || true
if [ -d "$BASE/processed/assets" ]; then
  magick montage -label '%f' -tile 4x -geometry 300x200+5+5 -background white \
    "$BASE"/processed/assets/infographics/*.png "$BASE"/processed/assets/photos/*.jpg \
    "$BASE"/processed/assets/mockups/*.png "$BASE"/processed/assets/icon-ai.png \
    "$WORK/sheets/asset_sheet.png" || true
fi

echo "== pixel-identity checks: raw summary PNGs vs pptx-embedded copies =="
W="$BASE/pipelines/work"
pairs=(
  "$RAW/Shrnutí - manažerský letní restart.png|$W/assets_raw/Shrnut_-_mana_ersk_letn_restart_s01_image1.png"
  "$RAW/Shrnutí - řešení problémů a konfliktů v týmu.png|$W/assets_raw/Shrnut_-_e_en_probl_m_a_konflikt_v_t_mu_s01_image1.png"
  "$RAW/Shrnutí - hromadná dovolená.png|$W/assets_raw/Shrnut_-_hromadn_dovolen_s01_image1.png"
  "$RAW/Shrnutí - letní týmový WS.png|$W/assets_raw/Shrnut_-_letn_t_mov_WS_s01_image1.png"
)
for pair in "${pairs[@]}"; do
  left="${pair%%|*}"; right="${pair##*|}"
  if [ -f "$left" ] && [ -f "$right" ]; then
    printf '%s vs %s : ' "$(basename "$left")" "$(basename "$right")"
    compare -metric RMSE "$left" "$right" /dev/null 2>&1 || true
    echo
  else
    echo "skip (missing $left or $right)"
  fi
done

echo "done. review artefacts in $WORK"
