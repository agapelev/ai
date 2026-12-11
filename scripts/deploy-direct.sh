#!/usr/bin/env bash
# Direct deploy to Cloudflare Workers, bypassing GitHub Actions
# (account billing-locked since ~2026-10-12, Actions jobs get no runner).
#
# Reuses the cf CLI OAuth token (~/.config/cloudflare/config/default.json)
# as CLOUDFLARE_API_TOKEN for wrangler. The token is short-lived; the
# `cf workers list` call below forces cf to refresh it first if expired.
#
# Usage: npm run deploy:direct   (or: bash scripts/deploy-direct.sh [wrangler args])
set -euo pipefail

CF_BIN="${CF_BIN:-$HOME/.local/bin/cf}"
if [ ! -x "$CF_BIN" ]; then
  CF_BIN="$(command -v cf || true)"
fi
if [ -z "$CF_BIN" ]; then
  echo "error: cf CLI not found (~/.local/bin/cf or PATH)" >&2
  exit 1
fi

CF_CONFIG="${CLOUDFLARE_CF_CONFIG:-$HOME/.config/cloudflare/config/default.json}"
if [ ! -f "$CF_CONFIG" ]; then
  echo "error: cf config not found at $CF_CONFIG — run 'cf auth login' first" >&2
  exit 1
fi

# If a real API token is already provided (e.g. CI), do not clobber it.
if [ -z "${CLOUDFLARE_API_TOKEN:-}" ]; then
  # Refresh OAuth token if expired (cf persists the new one back to the file)
  "$CF_BIN" workers list -q >/dev/null

  TOKEN="$(python3 -c "import json,sys; print(json.load(open(sys.argv[1]))['oauth_token'])" "$CF_CONFIG")"
  if [ -z "$TOKEN" ]; then
    echo "error: empty oauth_token in $CF_CONFIG" >&2
    exit 1
  fi

  export CLOUDFLARE_API_TOKEN="$TOKEN"
fi

export CLOUDFLARE_ACCOUNT_ID="${CLOUDFLARE_ACCOUNT_ID:-d236134971b30a4db3c418481c4d7eaa}"

exec npx wrangler deploy "$@"
