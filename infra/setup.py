"""Idempotent first-time host setup. Run over SSH as the skoda user."""

from __future__ import annotations

import shlex
from io import StringIO
from pathlib import Path

from pyinfra.api.deploy import deploy
from pyinfra.operations import files, server

from config import load_config
from render import render_ai_env, render_app_env

ROOT = Path(__file__).resolve().parent.parent
FILES = Path(__file__).resolve().parent / "files"
config = load_config("setup")


@deploy("Set up Skolead production files")
def setup() -> None:
    app_dir = str(config.app_dir)
    volume_name = config.volume_name
    quoted_app_dir = shlex.quote(app_dir)
    quoted_volume_name = shlex.quote(volume_name)
    command = f"""\
set -eu
if [ "$(id -un)" != skoda ]; then echo 'Run setup as skoda.' >&2; exit 1; fi
if ! id -nG | tr ' ' '\\n' | grep -Fxq docker; then
  echo 'User skoda must be in the docker group; no packages were installed.' >&2
  exit 1
fi
if ! command -v docker >/dev/null 2>&1 || ! docker compose version >/dev/null 2>&1; then
  echo 'Docker and Docker Compose are required; setup installs nothing.' >&2
  exit 1
fi
if ! command -v openssl >/dev/null 2>&1; then
  echo 'OpenSSL is required to generate initial secrets; setup installs nothing.' >&2
  exit 1
fi
app_dir={quoted_app_dir}
if [ ! -d "$app_dir" ] || [ "$(stat -c %U "$app_dir" 2>/dev/null || true)" != skoda ]; then
  sudo install -d -o skoda -g skoda -m 0700 "$app_dir"
fi
if [ "$(stat -c %a "$app_dir")" != 700 ]; then chmod 0700 "$app_dir"; fi
if [ ! -d "$app_dir/backups" ]; then
  mkdir -m 0700 "$app_dir/backups"
elif [ "$(stat -c %U "$app_dir/backups")" != skoda ]; then
  sudo chown skoda:skoda "$app_dir/backups"
  sudo chmod 0700 "$app_dir/backups"
else
  if [ "$(stat -c %a "$app_dir/backups")" != 700 ]; then
    chmod 0700 "$app_dir/backups"
  fi
fi
if ! docker volume inspect {quoted_volume_name} >/dev/null 2>&1; then
  docker volume create {quoted_volume_name} >/dev/null
fi
cd "$app_dir"
if [ ! -e secrets.env ]; then
  tmp=$(mktemp .secrets.env.XXXXXX)
  trap 'rm -f -- "$tmp"' EXIT
  umask 077
  {{
    printf 'PAYLOAD_SECRET=%s\\n' "$(openssl rand -hex 32)"
    printf 'POSTGRES_DB=skolead\\nPOSTGRES_USER=skolead\\n'
    printf 'POSTGRES_PASSWORD=%s\\n' "$(openssl rand -hex 32)"
  }} > "$tmp"
  chmod 0600 "$tmp"
  mv -n "$tmp" secrets.env
  rm -f -- "$tmp"
  trap - EXIT
fi
if [ "$(stat -c %a secrets.env)" != 600 ]; then chmod 0600 secrets.env; fi
"""
    server.shell(
        commands=[command],
    )

    files.put(
        src=str(ROOT / "compose.prod.yaml"),
        dest=f"{app_dir}/compose.prod.yaml",
        mode="0600",
    )
    files.put(
        src=StringIO(render_app_env(config)),
        dest=f"{app_dir}/.env",
        mode="0600",
    )
    # Rewritten on every setup run, so rotated AI credentials propagate.
    files.put(
        src=StringIO(render_ai_env(config)),
        dest=f"{app_dir}/ai.env",
        mode="0600",
    )
    for name in ("deploy.sh", "backup.sh", "restore.sh"):
        files.put(src=str(FILES / name), dest=f"{app_dir}/{name}", mode="0700")


setup()
