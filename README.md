# Solutekno Service & Maintenance Management

Portfolio / concept application for managing operational service requests, work orders, maintenance activities, and asset records.

> **Disclaimer:** PT Prima Teknik and all demo data are fictional and used solely for portfolio demonstration.

## Monorepo Structure

- `apps/web` (`@ssm/web`) — Next.js App Router + React + TypeScript + Tailwind CSS + shadcn/ui + TanStack Query + Axios
- `apps/api` (`@ssm/api`) — NestJS + TypeScript + TypeORM + PostgreSQL + Swagger/OpenAPI
- `packages/shared-types` (`@ssm/shared-types`) — Shared API contracts and domain enums (dual CJS/ESM build via `tsup`)
- `docker-compose.yml` — Local PostgreSQL 16 service

## Prerequisites

- Node.js `>= 22`
- pnpm `12.25.1`
- Docker & Docker Compose

## Getting Started

1. Install dependencies:

   ```bash
   pnpm install
   ```

2. Copy environment templates:

   ```bash
   cp .env.example .env
   cp apps/api/.env.example apps/api/.env
   cp apps/web/.env.example apps/web/.env.local
   ```

3. Start PostgreSQL:

   ```bash
   pnpm db:up
   ```

4. Build shared packages and run all apps in development mode:
   ```bash
   pnpm build
   pnpm dev
   ```

- Web: `http://localhost:3000`
- API: `http://localhost:3001/api/v1/health`
- Swagger Docs: `http://localhost:3001/api/docs`

## Useful Commands

- `pnpm build` — Build all workspaces via Turborepo
- `pnpm lint` — Run linters across all workspaces
- `pnpm typecheck` — Run TypeScript type-checking across all workspaces
- `pnpm test` — Run test suites across all workspaces
- `pnpm db:up` / `pnpm db:down` / `pnpm db:logs` — Manage local PostgreSQL container

# Solutekno Portable Deployment Kit

This folder contains a portable Docker Compose deployment baseline for Solutekno.

Start with `docs/DEPLOYMENT.md`. Copy `.env.example` to `.env`, configure secrets, then use `docker compose up -d --build` for HTTP/IP testing.

For Let's Encrypt, configure `APP_DOMAIN` and `CERTBOT_EMAIL`, issue the first certificate using the deployment guide, restart Nginx, then start the `tls` profile renewal service.

Local PostgreSQL development uses `docker-compose.dev.yml` (via `pnpm db:up`), while full-stack VPS deployment uses `docker-compose.yml`.
