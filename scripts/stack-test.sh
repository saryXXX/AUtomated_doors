#!/usr/bin/env bash
# Starts the whole stack from already built images (gaap-app:local, gaap-web:local) with throwaway
# secrets, waits for the first publish, runs the smoke test and stops everything again.
# Used by CI; also works locally: bash scripts/stack-test.sh
set -euo pipefail
cd "$(dirname "$0")/.."
port=${WEB_PORT:-18080}
export WEB_PORT=$port SITE_URL="http://localhost:$port/" COMPOSE_PROJECT_NAME=gaap-stack-test
# The code being tested, and nothing from a local .env (no test mailbox, no email).
export CODE_VERSION="${CODE_VERSION:-${GITHUB_SHA:-local}}" COMPOSE_PROFILES='' SMTP_URL='' MAIL_FROM='' NOTIFY_TO=''
POSTGRES_PASSWORD=$(head -c 24 /dev/urandom | od -An -tx1 | tr -d ' \n')
APP_KEY=$(head -c 32 /dev/urandom | od -An -tx1 | tr -d ' \n')
export POSTGRES_PASSWORD APP_KEY
trap 'docker compose down -v --remove-orphans >/dev/null 2>&1 || true' EXIT

docker compose up -d --no-build
echo "waiting for the first publish"
for _ in $(seq 1 90); do
	if curl -fs "http://localhost:$port/version.json" >/dev/null; then break; fi
	sleep 4
done
curl -fs "http://localhost:$port/version.json" || { docker compose logs --tail 60 publisher api; exit 1; }
echo
bash scripts/smoke.sh "http://localhost:$port"
