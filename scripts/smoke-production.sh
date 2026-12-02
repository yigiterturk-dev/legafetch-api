#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${1:-https://api.legafetch.com}"
BASE_URL="${BASE_URL%/}"

echo "checking $BASE_URL/health"
health=$(curl -fsS --max-time 15 "$BASE_URL/health")
grep -q '"status":"ok"' <<<"$health"

echo "checking $BASE_URL/ready"
ready=$(curl -fsS --max-time 15 "$BASE_URL/ready")
grep -q '"status":"ready"' <<<"$ready"

echo "checking unauthenticated API rejection"
status=$(curl -sS --max-time 15 -o /dev/null -w '%{http_code}' \
  -X POST "$BASE_URL/api/chat" \
  -H 'content-type: application/json' \
  --data '{"query":"smoke-test"}')
test "$status" = "401"

echo "production smoke checks passed"
