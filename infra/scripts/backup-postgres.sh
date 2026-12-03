#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
COMPOSE_PROJECT_NAME="${COMPOSE_PROJECT_NAME:-ssm-solutekno-service-maintenance-management}"
POSTGRES_USER="${POSTGRES_USER:-ssm_user}"
POSTGRES_DB="${POSTGRES_DB:-ssm_db}"
BACKUP_DIR="${BACKUP_DIR:-./backups}"
BACKUP_RETENTION_DAYS="${BACKUP_RETENTION_DAYS:-14}"

if [[ -z "${BACKUP_ENCRYPTION_KEY:-}" ]]; then
  echo "ERROR: BACKUP_ENCRYPTION_KEY must be set in environment." >&2
  exit 1
fi

mkdir -p "$BACKUP_DIR"
TIMESTAMP="$(date -u +%Y%m%dT%H%M%SZ)"
RAW_FILE="${BACKUP_DIR}/${POSTGRES_DB}-${TIMESTAMP}.dump"
OUT_FILE="${RAW_FILE}.gcm"
CHECKSUM_FILE="${OUT_FILE}.sha256"

trap 'rm -f "$RAW_FILE"' EXIT

echo "[backup] Dumping ${POSTGRES_DB} from project ${COMPOSE_PROJECT_NAME}..."
docker compose -p "$COMPOSE_PROJECT_NAME" exec -T postgres \
  pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc > "$RAW_FILE"

echo "[backup] Encrypting with AES-256-GCM (authenticated encryption)..."
node "${SCRIPT_DIR}/crypto-gcm.mjs" encrypt "$RAW_FILE" "$OUT_FILE"
rm -f "$RAW_FILE"

if command -v sha256sum >/dev/null 2>&1; then
  sha256sum "$OUT_FILE" > "$CHECKSUM_FILE"
else
  shasum -a 256 "$OUT_FILE" > "$CHECKSUM_FILE"
fi

echo "[backup] Created authenticated encrypted backup: $OUT_FILE"
echo "[backup] Checksum file: $CHECKSUM_FILE"

if [[ -n "${BACKUP_OFFHOST_CMD:-}" ]]; then
  echo "[backup] Syncing off-host..."
  eval "$BACKUP_OFFHOST_CMD"
fi

find "$BACKUP_DIR" -type f \( -name "*.dump.gcm" -o -name "*.dump.gcm.sha256" \) -mtime "+${BACKUP_RETENTION_DAYS}" -delete
echo "[backup] Completed."
