#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ENV_FILE="${ROOT_DIR}/.env.demo"
COMPOSE_FILES=(-f "${ROOT_DIR}/docker-compose.yml" -f "${ROOT_DIR}/docker-compose.demo.yml")

if [[ ! -f "${ENV_FILE}" ]]; then
  echo "ERROR: Missing ${ENV_FILE}. Copy .env.demo.example to .env.demo and set demo secrets first." >&2
  exit 1
fi

set -a
# shellcheck disable=SC1090
source "${ENV_FILE}"
set +a

PROJECT_NAME="${COMPOSE_PROJECT_NAME:-}"
DB_NAME="${DATABASE_NAME:-}"

if [[ "${PROJECT_NAME}" != "ssm-demo" ]]; then
  echo "ABORT: COMPOSE_PROJECT_NAME must be 'ssm-demo' (got '${PROJECT_NAME}'). Refusing to touch non-demo volumes." >&2
  exit 1
fi

if [[ -z "${DB_NAME}" || "${DB_NAME}" != *demo* ]]; then
  echo "ABORT: DATABASE_NAME must contain 'demo' (got '${DB_NAME}'). Refusing to reset non-demo database." >&2
  exit 1
fi

if [[ "${ALLOW_DEMO_SEED:-false}" != "true" ]]; then
  echo "ABORT: ALLOW_DEMO_SEED must be 'true' in .env.demo." >&2
  exit 1
fi

if [[ -z "${SEED_USER_PASSWORD:-}" || "${SEED_USER_PASSWORD}" == replace-with-* ]]; then
  echo "ABORT: Set a non-placeholder SEED_USER_PASSWORD in .env.demo." >&2
  exit 1
fi

echo "==> Resetting isolated demo project '${PROJECT_NAME}' (DB: '${DB_NAME}')..."
docker compose -p "${PROJECT_NAME}" "${COMPOSE_FILES[@]}" --env-file "${ENV_FILE}" down -v --remove-orphans

echo "==> Starting PostgreSQL..."
docker compose -p "${PROJECT_NAME}" "${COMPOSE_FILES[@]}" --env-file "${ENV_FILE}" up -d postgres

echo "==> Waiting for PostgreSQL healthcheck..."
for _ in $(seq 1 30); do
  if docker compose -p "${PROJECT_NAME}" "${COMPOSE_FILES[@]}" --env-file "${ENV_FILE}" exec -T postgres pg_isready -U "${POSTGRES_USER}" -d "${POSTGRES_DB}" >/dev/null 2>&1; then
    break
  fi
  sleep 2
done

echo "==> Running database migrations..."
docker compose -p "${PROJECT_NAME}" "${COMPOSE_FILES[@]}" --env-file "${ENV_FILE}" --profile migrate run --rm migrate

echo "==> Running idempotent demo seed..."
docker compose -p "${PROJECT_NAME}" "${COMPOSE_FILES[@]}" --env-file "${ENV_FILE}" --profile seed run --rm seed

echo "==> Starting demo application stack (api, web, nginx)..."
docker compose -p "${PROJECT_NAME}" "${COMPOSE_FILES[@]}" --env-file "${ENV_FILE}" up -d api web nginx

echo "==> Demo stack ready at http://127.0.0.1:${DEMO_PORT:-8080}"
