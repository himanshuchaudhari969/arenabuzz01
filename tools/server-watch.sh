#!/usr/bin/env bash
# Deploys the backend again when it stays down. Render's free server can get stuck on "502 Bad Gateway", where a
# restart does not help but a new deploy does. Run by .github/workflows/server-watch.yml.
#
# HEALTH_URL       the backend's health check
# DEPLOY_HOOK_URL  the service's secret deploy hook (Render → Settings → Deploy Hook)
# PAUSE            seconds between two checks (default 45)
set -euo pipefail

CHECKS=5           # this many failed checks in a row mean "down", so a normal deploy or a slow start is left alone
CHECKS_AFTER=10    # how often to look for the server after the new deploy
PAUSE=${PAUSE:-45}

# True as soon as one of $1 checks answers 200. A sleeping server gets 60 seconds to wake up.
is_up() {
  local status
  for ((i = 1; i <= $1; i++)); do
    status=$(curl -s -o /dev/null -w '%{http_code}' --max-time 60 "$HEALTH_URL" || true)
    echo "Check $i: $status"
    [[ $status == 200 ]] && return 0
    ((i < $1)) && sleep "$PAUSE"
  done
  return 1
}

if is_up "$CHECKS"; then
  echo "The server is up."
  exit 0
fi

if [[ -z ${DEPLOY_HOOK_URL:-} ]]; then
  echo "::error::The server is down, and the secret RENDER_DEPLOY_HOOK_URL is missing."
  exit 1
fi

echo "::warning::The server is down. Deploying it again."
curl -fsS -o /dev/null --max-time 60 -X POST "$DEPLOY_HOOK_URL"
sleep "$PAUSE"

if is_up "$CHECKS_AFTER"; then
  echo "The server is up again."
else
  echo "::error::The server is still down after a new deploy. Look at its logs on Render."
  exit 1
fi
