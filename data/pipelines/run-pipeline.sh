#!/usr/bin/env bash
# Re-run the full data-processing task with the opencode agent.
# PROMPT.md contains the complete, self-contained instructions.
#
# Usage: bash run-pipeline.sh [extra opencode args...]
set -euo pipefail
cd "$(dirname "$0")"
exec opencode run -f PROMPT.md "$@"
