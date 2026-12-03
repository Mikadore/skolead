# syntax=docker/dockerfile:1
#
# Single multi-stage Dockerfile shared by development, CI and production.
# Keep the same Node.js and pnpm versions as package.json/packageManager.

ARG NODE_VERSION=24.22.3
ARG PNPM_VERSION=10.17.1

# ------------------------------------------------------------------------------
# base: shared toolchain
# ------------------------------------------------------------------------------
FROM node:${NODE_VERSION}-slim AS base
ARG PNPM_VERSION
ENV NEXT_TELEMETRY_DISABLED=1 \
    HUSKY=0 \
    npm_config_store_dir=/pnpm/store
# Debian slim with reliable glibc for native dependencies (sharp, swc).
RUN npm install -g "pnpm@${PNPM_VERSION}" --no-fund --no-audit \
    && mkdir -p /app /pnpm/store \
    && chown -R node:node /app /pnpm
WORKDIR /app
# Unprivileged user (uid 1000) so files generated in mounted volumes stay
# writable from the host without root-owned artifacts in the repository.
USER node

# ------------------------------------------------------------------------------
# deps: install dependencies (dev deps included for downstream build/dev/CI)
# ------------------------------------------------------------------------------
FROM base AS deps
COPY --chown=node:node package.json pnpm-lock.yaml .npmrc ./
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store,uid=1000,gid=1000 \
    pnpm install --frozen-lockfile

# ------------------------------------------------------------------------------
# dev: development server with bind-mounted source and hot reloading
# ------------------------------------------------------------------------------
FROM deps AS dev
# next dev requires development; next build (below) requires production.
ENV NODE_ENV=development
EXPOSE 3000
CMD ["pnpm", "dev", "--hostname", "0.0.0.0"]

# ------------------------------------------------------------------------------
# ci: run lint/format/typecheck/build inside the container
# ------------------------------------------------------------------------------
FROM deps AS ci
ENV NODE_ENV=production
COPY --chown=node:node . .

# ------------------------------------------------------------------------------
# init: migrations and demo seeding; no Next.js build output is needed
# ------------------------------------------------------------------------------
FROM deps AS init
ENV NODE_ENV=production
COPY --chown=node:node tsconfig.json ./tsconfig.json
COPY --chown=node:node src ./src
COPY --chown=node:node scripts/seed.ts ./scripts/seed.ts

# ------------------------------------------------------------------------------
# build: production compilation; must not require real secrets or a database
# ------------------------------------------------------------------------------
FROM deps AS build
ENV NODE_ENV=production
# Only app inputs belong here. Test, docs and tooling edits should not invalidate
# the production Next.js build layer.
COPY --chown=node:node next.config.ts postcss.config.mjs tsconfig.json ./
COPY --chown=node:node src ./src
COPY --chown=node:node public ./public
# Keep the parent directory writable by `node`; BuildKit mounts only cache.
RUN mkdir -p .next
# Placeholder values satisfy configuration validation during code generation
# and `next build` (which additionally runs in the Next.js build phase). They
# are set inline so nothing is baked into image config: runtime images accept
# real configuration at runtime, and the runner stage starts from `base`.
RUN --mount=type=cache,id=skolead-next-cache,target=/app/.next/cache,uid=1000,gid=1000 \
    DATABASE_URL=postgresql://placeholder:placeholder@localhost:5432/placeholder \
    PAYLOAD_SECRET=build-placeholder-secret-change-me-before-running-0000000 \
    APP_URL=http://localhost:3000 \
    pnpm generate:types \
    && DATABASE_URL=postgresql://placeholder:placeholder@localhost:5432/placeholder \
       PAYLOAD_SECRET=build-placeholder-secret-change-me-before-running-0000000 \
       APP_URL=http://localhost:3000 \
       pnpm build

# ------------------------------------------------------------------------------
# runner: production server (Next.js standalone output)
# ------------------------------------------------------------------------------
FROM base AS runner
ENV NODE_ENV=production \
    PORT=3000 \
    HOSTNAME=0.0.0.0
WORKDIR /app
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
USER node
EXPOSE 3000
CMD ["node", "server.js"]

# Test-only app image. The mock server is included and started only by the
# ephemeral test Compose override; the production runner remains unchanged.
FROM runner AS test-runner
COPY --chown=node:node tests/mock-ai/server.mjs ./tests/mock-ai/server.mjs
CMD ["sh", "-c", "node tests/mock-ai/server.mjs & exec node server.js"]
