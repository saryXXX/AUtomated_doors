#!/usr/bin/env bash
# Checks a running copy of the site, dashboard and API from the outside: scripts/smoke.sh http://localhost:8080
set -euo pipefail
base=${1:?base URL}; base=${base%/}
fails=0
expect() { # expect <status> <path> [header that must be present]
	local got
	got=$(curl -s -o /dev/null -w '%{http_code}' "$base$2" || true)
	if [ "$got" != "$1" ]; then echo "FAIL $2: $got, expected $1"; fails=$((fails + 1)); else echo "ok   $2 $got"; fi
	if [ -n "${3:-}" ] && ! grep -qi "^$3:" <<< "$(curl -sI "$base$2")"; then echo "FAIL $2: no $3 header"; fails=$((fails + 1)); fi
}
expect 200 /healthz
expect 200 / content-security-policy
expect 200 /products/ strict-transport-security
expect 308 /products
expect 200 /products/bi-parting-sliding-door/
expect 200 /quote/
expect 404 /this-page-does-not-exist
expect 200 /sitemap.xml
expect 200 /robots.txt
expect 200 /favicon.svg cache-control
expect 200 /version.json
expect 200 /media/film/entrance-d-open.webp cache-control
expect 200 /admin/ content-security-policy
expect 308 /admin
expect 401 /api/auth/me
home=$(curl -s "$base/" || true)
js=$(grep -oE '/assets/index-[A-Za-z0-9_-]+\.js' <<< "$home" | sed -n 1p || true)
if [ -n "$js" ]; then expect 200 "$js" cache-control; else echo "FAIL no script in /"; fails=$((fails + 1)); fi
if [ "$fails" -ne 0 ]; then echo "$fails smoke check(s) failed"; exit 1; fi
echo "Smoke test passed"
