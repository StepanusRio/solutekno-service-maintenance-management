#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${BASE_URL:-http://127.0.0.1}"
COMPOSE_PROJECT_NAME="${COMPOSE_PROJECT_NAME:-ssm-solutekno-service-maintenance-management}"
POSTGRES_USER="${POSTGRES_USER:-ssm_user}"
POSTGRES_DB="${POSTGRES_DB:-ssm_db}"
DISK_WARN_PCT="${DISK_WARN_PCT:-85}"

notify_alert() {
  local msg="$1"
  echo "[ALERT] $msg" >&2
  if [[ -n "${ALERT_WEBHOOK_URL:-}" ]]; then
    curl -fsS -X POST -H 'Content-Type: application/json' \
      -d "{\"text\":\"SSM Alert: ${msg}\"}" "$ALERT_WEBHOOK_URL" >/dev/null || true
  fi
}

if ! curl -fsS "${BASE_URL}/healthz" >/dev/null; then
  notify_alert "Nginx /healthz check failed at ${BASE_URL}/healthz"
  exit 1
fi

if ! curl -fsS "${BASE_URL}/api/v1/health" >/dev/null; then
  notify_alert "API /api/v1/health check failed at ${BASE_URL}/api/v1/health"
  exit 1
fi

if ! docker compose -p "$COMPOSE_PROJECT_NAME" exec -T postgres pg_isready -U "$POSTGRES_USER" -d "$POSTGRES_DB" >/dev/null; then
  notify_alert "PostgreSQL pg_isready failed for ${POSTGRES_DB}"
  exit 1
fi

DISK_PCT="$(df -P / | awk 'NR==2 {gsub("%","",$5); print $5}')"
if [[ "${DISK_PCT:-0}" -ge "$DISK_WARN_PCT" ]]; then
  notify_alert "Root disk usage at ${DISK_PCT}% (>= ${DISK_WARN_PCT}%)"
  exit 1
fi

if [[ -n "${APP_DOMAIN:-}" ]]; then
  EXPIRY_DATE="$(echo | openssl s_client -servername "$APP_DOMAIN" -connect "${APP_DOMAIN}:443" 2>/dev/null | openssl x509 -noout -enddate 2>/dev/null | cut -d= -f2 || true)"
  if [[ -z "$EXPIRY_DATE" ]]; then
    notify_alert "Unable to read TLS certificate for ${APP_DOMAIN}"
    exit 1
  fi
  echo "[monitor] TLS expires: $EXPIRY_DATE"
fi

echo "[monitor] OK (nginx, api, postgres healthy; disk=${DISK_PCT}%)"
