#!/usr/bin/env bash
# Builds both images locally for the server's platform, ships them over SSH and restarts the stack.
#
#   DEPLOY_HOST=user@server scripts/deploy.sh
#
# Optional: DEPLOY_DIR (default kingdom-defense, relative to the remote home directory),
# DEPLOY_PLATFORM (default linux/amd64).
# The server needs Docker with Compose, the user in the docker group, and DEPLOY_DIR/.env
# with at least JWT_SECRET, POSTGRES_PASSWORD and COMPOSE_PROFILES=app (see docs/deployment.md).
set -euo pipefail

: "${DEPLOY_HOST:?Set DEPLOY_HOST, e.g. DEPLOY_HOST=user@192.168.0.10}"
# Relative paths resolve against the remote home directory (a local "~" would expand here).
DEPLOY_DIR="${DEPLOY_DIR:-kingdom-defense}"
PLATFORM="${DEPLOY_PLATFORM:-linux/amd64}"
SSH=(ssh -o BatchMode=yes "$DEPLOY_HOST")

cd "$(git rev-parse --show-toplevel)"
if [[ -n "$(git status --porcelain)" ]]; then
  echo "Commit or stash your changes first: only committed code is deployed." >&2
  exit 1
fi
TAG="$(git rev-parse --short HEAD)"

echo "==> Checking the server"
"${SSH[@]}" "test -f $DEPLOY_DIR/.env" || {
  echo "Missing $DEPLOY_DIR/.env on $DEPLOY_HOST (see docs/deployment.md)." >&2
  exit 1
}

echo "==> Building images $TAG for $PLATFORM"
for app in api web; do
  docker buildx build --platform "$PLATFORM" --load \
    -f "apps/$app/Dockerfile" \
    -t "kingdom-defense-$app:$TAG" -t "kingdom-defense-$app:latest" .
done

echo "==> Shipping compose files and images"
git archive --format=tar HEAD docker-compose.yml | "${SSH[@]}" "mkdir -p $DEPLOY_DIR && tar -x -C $DEPLOY_DIR"
docker save "kingdom-defense-api:$TAG" "kingdom-defense-api:latest" \
  "kingdom-defense-web:$TAG" "kingdom-defense-web:latest" | gzip -1 | "${SSH[@]}" 'gunzip | docker load'

echo "==> Restarting the stack"
"${SSH[@]}" "cd $DEPLOY_DIR && IMAGE_TAG=$TAG docker compose up -d --no-build --wait && docker compose ps"

echo "==> Deployed $TAG to $DEPLOY_HOST"
