#!/usr/bin/env bash
set -Eeuo pipefail
umask 077

cd "$(dirname -- "${BASH_SOURCE[0]}")"
exec 9>.deploy.lock
flock 9

usage() {
  echo 'Usage: ./restore.sh [--yes] backups/<timestamp>.dump' >&2
  exit 2
}

assume_yes=false
if [[ "${1:-}" == '--yes' ]]; then
  assume_yes=true
  shift
fi
[[ $# -eq 1 ]] || usage
dump=$1
[[ -f "$dump" ]] || { echo "Backup file not found: $dump" >&2; exit 1; }

if [[ "$assume_yes" != true ]]; then
  read -r -p "Restore $dump and replace the current database? [y/N] " answer
  [[ "$answer" == [yY] || "$answer" == [yY][eE][sS] ]] || {
    echo 'Restore cancelled.'
    exit 1
  }
fi

compose() {
  local env_files=(--env-file .env --env-file secrets.env)
  if [[ -f release.env ]]; then
    env_files+=(--env-file release.env)
  fi
  docker compose "${env_files[@]}" -f compose.prod.yaml "$@"
}

./backup.sh
compose stop app
compose exec -T db dropdb --if-exists --force -U skolead --maintenance-db=postgres skolead
compose exec -T db createdb -U skolead skolead
compose exec -T db pg_restore --exit-on-error -U skolead -d skolead < "$dump"
compose up -d --wait --no-deps app
echo "Database restored from $dump."
