#!/usr/bin/env bash
set -euo pipefail

if [[ $# -lt 1 ]]; then
  echo "Usage: $0 <backup-file.dump.enc> [target-db-name]" >&2
  exit 1
fi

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

echo "[restore] Recreating isolated database ${TARGET_DB}..."
docker compose -p "$COMPOSE_PROJECT_NAME" exec -T postgres \
  psql -U "$POSTGRES_USER" -d postgres -c "DROP DATABASE IF EXISTS \"${TARGET_DB}\";"
docker compose -p "$COMPOSE_PROJECT_NAME" exec -T postgres \
  psql -U "$POSTGRES_USER" -d postgres -c "CREATE DATABASE \"${TARGET_DB}\";"

echo "[restore] Decrypting and restoring ${BACKUP_FILE} -> ${TARGET_DB}..."
openssl enc -d -aes-256-cbc -pbkdf2 -iter 100000 -in "$BACKUP_FILE" -pass env:BACKUP_ENCRYPTION_KEY \
  | docker compose -p "$COMPOSE_PROJECT_NAME" exec -T postgres \
      pg_restore -U "$POSTGRES_USER" -d "$TARGET_DB" --no-owner --no-privileges

echo "[restore] Verifying restored row counts in ${TARGET_DB}..."
docker compose -p "$COMPOSE_PROJECT_NAME" exec -T postgres \
  psql -U "$POSTGRES_USER" -d "$TARGET_DB" -c "SELECT (SELECT COUNT(*) FROM work_orders) AS work_orders, (SELECT COUNT(*) FROM assets) AS assets, (SELECT COUNT(*) FROM users) AS users;"

echo "[restore] Isolated restore drill completed."
