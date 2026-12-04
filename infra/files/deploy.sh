#!/usr/bin/env bash
set -Eeuo pipefail
umask 077

cd "$(dirname -- "${BASH_SOURCE[0]}")"
exec 9>.deploy.lock
flock 9

docker_config=''
image_digest=''

compose() {
  docker compose \
    --env-file .env \
    --env-file secrets.env \
    --profile tools \
    -f compose.prod.yaml \
    "$@"
}

cleanup() {
  rm -f -- .deploy.token .deploy.env seed.env
  if [[ -n "$docker_config" ]]; then
    rm -rf -- "$docker_config"
  fi
}

finish() {
  local status=$?
  trap - EXIT
  if ((status != 0)); then
    echo "Deployment failed (exit $status). Recent app logs:"
    compose logs --no-color --tail=100 app || true
  fi
  cleanup || true
  exit "$status"
}
trap finish EXIT

if [[ ! -s .deploy.env || ! -s seed.env ]]; then
  echo 'Missing temporary deployment input; run infra/deploy.py.' >&2
  exit 1
fi

# The uploaded file contains only validated, non-secret digest and username values.
source .deploy.env
image_digest=${IMAGE_DIGEST:?IMAGE_DIGEST is required}
image_repository=${IMAGE_REPOSITORY:?IMAGE_REPOSITORY is required}
if [[ ! "$image_digest" =~ ^sha256:[0-9a-f]{64}$ ]]; then
  echo 'IMAGE_DIGEST must be sha256 followed by 64 lowercase hex characters.' >&2
  exit 1
fi
if [[ ! "$image_repository" =~ ^[a-z0-9.-]+(:[0-9]+)?(/[a-z0-9._-]+)+$ ]]; then
  echo 'IMAGE_REPOSITORY is invalid.' >&2
  exit 1
fi
export APP_IMAGE_DIGEST="$image_digest"
export APP_IMAGE_REPOSITORY="$image_repository"

if [[ "$image_repository" == ghcr.io/* ]]; then
  if [[ ! -s .deploy.token || ! "${GHCR_USER:-}" =~ ^[A-Za-z0-9][A-Za-z0-9._-]*$ ]]; then
    echo 'GHCR_USER and the temporary token are required for GHCR.' >&2
    exit 1
  fi
  docker_config=$(mktemp -d .docker-config.XXXXXX)
  chmod 0700 "$docker_config"
  export DOCKER_CONFIG="$PWD/$docker_config"
  docker login ghcr.io \
    --username "$GHCR_USER" \
    --password-stdin < .deploy.token
fi

compose pull app migrate
compose up -d --wait db
./backup.sh
compose run --rm --no-deps migrate
compose run --rm --no-deps -e DEMO_ACCOUNTS_ENABLED=true migrate pnpm db:seed
compose up -d --wait --no-deps app

release_tmp=$(mktemp .release.env.XXXXXX)
printf 'APP_IMAGE_DIGEST=%s\n' "$image_digest" > "$release_tmp"
chmod 0600 "$release_tmp"
mv -f -- "$release_tmp" release.env
echo "Deployment succeeded for ${image_digest}."
