# Build context must be the monorepo root:
# docker build -f apps/api/Dockerfile .
FROM node:22-alpine AS base
RUN apk add --no-cache libc6-compat
RUN corepack enable
WORKDIR /repo

FROM base AS pruner
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm exec turbo prune @ssm/api --docker

FROM base AS builder
WORKDIR /app
COPY --from=pruner /repo/out/json/ ./
COPY --from=pruner /repo/out/pnpm-lock.yaml ./pnpm-lock.yaml
RUN pnpm install --frozen-lockfile
COPY --from=pruner /repo/out/full/ ./
COPY --from=pruner /repo/tsconfig.base.json ./tsconfig.base.json
RUN pnpm exec turbo run build --filter=@ssm/api...

FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production

# Install only production dependencies from the pruned workspace.
COPY --from=pruner /repo/out/json/ ./
COPY --from=pruner /repo/out/pnpm-lock.yaml ./pnpm-lock.yaml
RUN pnpm install --prod --frozen-lockfile

# Keep the API app and its built workspace dependencies at their workspace paths.
COPY --from=builder /app/apps/api/dist ./apps/api/dist
COPY --from=builder /app/packages/shared-types ./packages/shared-types

WORKDIR /app/apps/api
EXPOSE 3001
CMD ["node", "dist/main.js"]
