"""Deploy one GHCR image digest without sudo."""

from __future__ import annotations

from io import StringIO
from pathlib import Path

from pyinfra.api.deploy import deploy
from pyinfra.operations import files, server

from config import load_config
from render import render_ai_env, render_app_env, render_deploy_env, render_seed_env

ROOT = Path(__file__).resolve().parent.parent
FILES = Path(__file__).resolve().parent / "files"
config = load_config("deploy")


@deploy("Deploy Skolead by image digest")
def deploy_skolead() -> None:
    app_dir = str(config.app_dir)
    command = f"""\
set -eu
if [ "$(id -un)" != skoda ]; then echo 'Deploy must run as skoda.' >&2; exit 1; fi
if [ ! -d {app_dir!r} ] || [ ! -w {app_dir!r} ]; then
  echo 'Run infra/setup.py first; the application directory must be writable by skoda.' >&2
  exit 1
fi
if ! id -nG | tr ' ' '\\n' | grep -Fxq docker; then
  echo 'User skoda must be in the docker group.' >&2
  exit 1
fi
if ! command -v docker >/dev/null 2>&1 || ! docker compose version >/dev/null 2>&1; then
  echo 'Docker and Docker Compose are required.' >&2
  exit 1
fi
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
    # Always rewritten (even when empty), so adding, rotating or removing AI
    # credentials propagates on the next deployment.
    files.put(
        src=StringIO(render_ai_env(config)),
        dest=f"{app_dir}/ai.env",
        mode="0600",
    )
    for name in ("deploy.sh", "backup.sh", "restore.sh"):
        files.put(src=str(FILES / name), dest=f"{app_dir}/{name}", mode="0700")

    files.put(
        src=StringIO(render_deploy_env(config)),
        dest=f"{app_dir}/.deploy.env",
        mode="0600",
    )
    files.put(
        src=StringIO(render_seed_env(config)),
        dest=f"{app_dir}/seed.env",
        mode="0600",
    )
    if config.github_token is not None:
        files.put(
            src=StringIO(config.github_token.get_secret_value() + "\n"),
            dest=f"{app_dir}/.deploy.token",
            mode="0600",
        )
    server.shell(commands=[f"cd {app_dir!r} && ./deploy.sh"])


deploy_skolead()
