# Production deployment

This directory manages the single VPS with pyinfra. Run commands from `infra/`.
`config.py` is the only module that reads environment variables; its frozen
Pydantic model validates settings before pyinfra connects.

## First-time setup

Set `DEPLOY_HOST` to the VPS public IP or DNS name and `SSH_KEY_PATH` to the
private key whose public key is in `skoda`'s `authorized_keys`. The committed
`host_key.pub` pins the VPS key; inventory binds it to `DEPLOY_HOST` and enables
strict host key checking.

```sh
uv sync --locked
export DEPLOY_HOST=<public-ip-or-dns>
export SSH_KEY_PATH="$HOME/.ssh/CONTABO_SKODA.key"
uv run pyinfra inventory.py setup.py
```

Setup checks the remote user, Docker group and Docker Compose. It does not install
packages. It creates `/srv/apps/skolead` and `backups/` with mode `0700`, creates
the external database volume if missing, renders the non-secret `.env`, and
generates `secrets.env` once with mode `0600`. Existing secrets are never replaced.
It uploads `compose.prod.yaml` and the deploy, backup and restore scripts.

## Deploy

The GitHub `production` environment provides `SSH_KEY`, `DEPLOY_HOST`,
`DEMO_ADMIN_PASSWORD`, and `DEMO_USER_PASSWORD`. Actions supplies
`GITHUB_TOKEN`; the workflow uses `github.actor` as `GHCR_USER` and the publish
job's `IMAGE_DIGEST` output. Demo passwords must be at least 8 characters.

For the local loopback-registry check only, set `APP_IMAGE_REPOSITORY` to the
temporary registry name (for example `127.0.0.1:5000/skolead`). GHCR credentials
are required for `ghcr.io/...`; the local registry check skips GHCR login.

For a manual deploy, also provide `SSH_KEY_PATH`, `IMAGE_DIGEST`, `GHCR_USER`,
`GITHUB_TOKEN`, and both demo passwords, then run:

```sh
uv run pyinfra --yes inventory.py deploy.py
```

The deploy refreshes Compose, `.env`, and scripts; uploads GHCR and seed inputs as
mode-0600 temporary files; and runs `deploy.sh` without sudo. The script serializes
deployments with `flock`, pulls by digest using a temporary Docker config, backs
up the database, migrates, seeds, and waits for app health. Its trap removes the
token, seed file, deploy inputs and Docker config. `release.env` is replaced only
after `/api/health` reports a reachable database. Failed migrations leave the
current app running; failed app health checks fail the job with recent logs.
There is no automatic rollback.

## Server files and database recovery

| Path                                       | Contents                                                              | Mode / lifecycle                                   |
| ------------------------------------------ | --------------------------------------------------------------------- | -------------------------------------------------- |
| `.env`                                     | `APP_URL`, `APP_PORT`, `AI_ENABLED=false`, repository and volume name | `0600`, refreshed by setup/deploy                  |
| `secrets.env`                              | `PAYLOAD_SECRET`, `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` | `0600`, generated once                             |
| `release.env`                              | Active `APP_IMAGE_DIGEST`                                             | `0600`, updated only after successful health check |
| `seed.env`, `.deploy.token`, `.deploy.env` | Temporary demo credentials, GHCR token, image digest and username     | `0600`, removed by deploy trap                     |
| `backups/<timestamp>.dump`                 | Verified PostgreSQL custom-format backup                              | `0600`, retained until manually removed            |

On the VPS:

```sh
./backup.sh
./restore.sh backups/<timestamp>.dump
./restore.sh --yes backups/<timestamp>.dump
```

Backups are written atomically and checked with `pg_restore --list`. Restore asks
before it takes a safety backup, stops the app, recreates the database, restores
the dump with `--exit-on-error`, then starts and health-checks the app. No backup
schedule, pruning, or off-site copy is configured.

To roll back the app image, deploy a previously published digest through
`deploy.py`. Restore the database separately when required and after confirming
that the target image is compatible with that snapshot. Seeding never resets an
existing account password; use `/admin` to change it. A read-only public demo
account is deferred until a separate role and access rules are implemented.

## Validation

```sh
uv run ruff check .
uv run ruff format --check .
uv run mypy --strict
uv run pytest
```
