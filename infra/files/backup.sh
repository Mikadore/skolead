#!/usr/bin/env bash
set -Eeuo pipefail
umask 077

cd "$(dirname -- "${BASH_SOURCE[0]}")"

compose() {
  local env_files=(--env-file .env --env-file secrets.env)
  if [[ -f release.env ]]; then
    env_files+=(--env-file release.env)
  fi
  docker compose "${env_files[@]}" -f compose.prod.yaml "$@"
}

mkdir -p backups
chmod 0700 backups
timestamp=$(date -u +%Y%m%dT%H%M%S.%NZ)
destination="backups/${timestamp}.dump"
temporary=$(mktemp "backups/.${timestamp}.XXXXXX")
trap 'rm -f -- "$temporary"' EXIT

compose exec -T db pg_dump -Fc -U skolead -d skolead > "$temporary"
compose exec -T db pg_restore --list < "$temporary" >/dev/null
chmod 0600 "$temporary"
mv -n -- "$temporary" "$destination"
if [[ -e "$temporary" ]]; then
  echo "Backup already exists at $destination; refusing to overwrite it." >&2
  exit 1
fi
trap - EXIT
echo "Database backup created: $destination"
