#!/usr/bin/env bash
set -euo pipefail

if [[ $# -lt 1 ]]; then
  echo "Usage: $0 <backup-file.dump.gcm> [target-db-name]" >&2
  exit 1
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKUP_FILE="$1"
TARGET_DB="${2:-ssm_restore_verify}"
COMPOSE_PROJECT_NAME="${COMPOSE_PROJECT_NAME:-ssm-solutekno-service-maintenance-management}"
POSTGRES_USER="${POSTGRES_USER:-ssm_user}"
ALLOW_OVERWRITE="${ALLOW_OVERWRITE:-false}"

if [[ -z "${BACKUP_ENCRYPTION_KEY:-}" ]]; then
  echo "ERROR: BACKUP_ENCRYPTION_KEY must be set in environment." >&2
  exit 1
fi

if [[ ! -f "$BACKUP_FILE" ]]; then
  echo "ERROR: Backup file not found: $BACKUP_FILE" >&2
  exit 1
fi

if [[ "$TARGET_DB" == "ssm_db" && "$ALLOW_OVERWRITE" != "true" ]]; then
  echo "ERROR: Refusing to restore directly over primary database '$TARGET_DB'. Set ALLOW_OVERWRITE=true or use an isolated target DB." >&2
  exit 1
fi

CHECKSUM_FILE="${BACKUP_FILE}.sha256"
if [[ -f "$CHECKSUM_FILE" ]]; then
  echo "[restore] Verifying SHA-256 checksum..."
  if command -v sha256sum >/dev/null 2>&1; then
    sha256sum -c "$CHECKSUM_FILE"
  else
    shasum -a 256 -c "$CHECKSUM_FILE"
  fi
fi

TMP_DUMP="$(mktemp /tmp/ssm-restore-XXXXXX.dump)"
trap 'rm -f "$TMP_DUMP"' EXIT

echo "[restore] Decrypting and verifying GCM auth tag..."
node "${SCRIPT_DIR}/crypto-gcm.mjs" decrypt "$BACKUP_FILE" "$TMP_DUMP"

echo "[restore] Recreating isolated database ${TARGET_DB}..."
docker compose -p "$COMPOSE_PROJECT_NAME" exec -T postgres \
  psql -U "$POSTGRES_USER" -d postgres -c "DROP DATABASE IF EXISTS \"${TARGET_DB}\";"
docker compose -p "$COMPOSE_PROJECT_NAME" exec -T postgres \
  psql -U "$POSTGRES_USER" -d postgres -c "CREATE DATABASE \"${TARGET_DB}\";"

echo "[restore] Restoring ${BACKUP_FILE} -> ${TARGET_DB}..."
docker compose -p "$COMPOSE_PROJECT_NAME" exec -T postgres \
  pg_restore -U "$POSTGRES_USER" -d "$TARGET_DB" --no-owner --no-privileges < "$TMP_DUMP"

echo "[restore] Verifying restored row counts in ${TARGET_DB}..."
docker compose -p "$COMPOSE_PROJECT_NAME" exec -T postgres \
  psql -U "$POSTGRES_USER" -d "$TARGET_DB" -c "SELECT (SELECT COUNT(*) FROM work_orders) AS work_orders, (SELECT COUNT(*) FROM assets) AS assets, (SELECT COUNT(*) FROM users) AS users;"

echo "[restore] Isolated restore drill completed."
