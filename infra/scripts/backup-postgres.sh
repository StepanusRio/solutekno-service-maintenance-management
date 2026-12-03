#!/usr/bin/env bash
set -euo pipefail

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
OUT_FILE="${BACKUP_DIR}/${POSTGRES_DB}-${TIMESTAMP}.dump.enc"
CHECKSUM_FILE="${OUT_FILE}.sha256"

echo "[backup] Dumping ${POSTGRES_DB} from project ${COMPOSE_PROJECT_NAME}..."
docker compose -p "$COMPOSE_PROJECT_NAME" exec -T postgres \
  pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc \
  | openssl enc -aes-256-cbc -pbkdf2 -iter 100000 -salt -pass env:BACKUP_ENCRYPTION_KEY -out "$OUT_FILE"

if command -v sha256sum >/dev/null 2>&1; then
  sha256sum "$OUT_FILE" > "$CHECKSUM_FILE"
else
  shasum -a 256 "$OUT_FILE" > "$CHECKSUM_FILE"
fi

echo "[backup] Created encrypted backup: $OUT_FILE"
echo "[backup] Checksum file: $CHECKSUM_FILE"

if [[ -n "${BACKUP_OFFHOST_CMD:-}" ]]; then
  echo "[backup] Syncing off-host..."
  eval "$BACKUP_OFFHOST_CMD"
fi

find "$BACKUP_DIR" -type f \( -name "*.dump.enc" -o -name "*.dump.enc.sha256" \) -mtime "+${BACKUP_RETENTION_DAYS}" -delete
echo "[backup] Completed."
