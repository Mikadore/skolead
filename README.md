# Leadership Journey — hackathon project

A bilingual (English/Czech), gamified leadership onboarding platform. This repository
currently contains the **application foundation**: a single Next.js modular monolith with
Payload CMS, tRPC, PostgreSQL, Docker-based development and CI. The onboarding domain
(content models, gamification) is built on top of this scaffold.

## Architecture

```text
                Browser / Installed PWA
                          |
            +-------------+-------------+
            |                           |
     Learner frontend             Payload Admin (/admin)
            |                           |
     +------+-------+                   |
     |              |                   |
    tRPC         AI SDK POST /api/chat  |
     |              |                   |
     +------+-------+-------------------+
            |
     Auth boundary (src/server/auth)
            |
     Business logic
            |
     +------+--------+
     |               |
 Payload Local   Direct Drizzle
 API             (escape hatch only)
     |               |
     +------+--------+
            |
   @payloadcms/db-postgres
            |
        PostgreSQL
```

- **Next.js 16 (App Router)** — routing, rendering, HTTP runtime. Route groups:
  `(frontend)` learner PWA, `(payload)` admin interface, `src/app/api/*` application API.
- **Payload CMS 3** — persistence, schema authority (migrations), authentication,
  access control, admin UI, localized content (Lexical rich text included).
- **tRPC 11 + TanStack Query** — primary application API (`/api/trpc`), end-to-end types.
- **Zod 4** — runtime-validated app configuration, tRPC inputs, form schemas, chat contract.
- **next-intl** — static UI translations (cookie-based locale, no URL prefixes).
  Payload localization handles editable multilingual content.
- **AI SDK 7** — streaming chat endpoint (`/api/chat`); optional, app runs without it.
- **PWA** — web manifest, icons, minimal service worker (static assets only).

PostgreSQL is the only required infrastructure service. No Redis, queues, Prisma,
separate backend, or monorepo.

### Stack versions

| Tool             | Version                          |
| ---------------- | -------------------------------- |
| Node.js (Docker) | 24.22.3 (pinned in `Dockerfile`) |
| pnpm             | 10.17.1 (`packageManager`)       |
| Next.js / React  | 16.5.0 / 19.3.1                  |
| Payload          | 3.94.2                           |
| TypeScript       | 6.0.3 (strict)                   |
| Tailwind CSS     | 4.3.5                            |
| AI SDK           | 7.x                              |

## Prerequisites

- **Docker and Docker Compose** (primary workflow).
- For Git hooks (pre-commit lint/format) on the host: Node.js ≥ 22.23.5 and pnpm 10
  (`corepack enable` or a pnpm install). CI and containers never run Git hooks.
- Optionally, for native (non-Docker) development: Node.js 24 LTS and pnpm 10.

## Setup

1. Download the provided files from Slack into `data/raw/`. Keep their names and
   contents unchanged (raw files are not committed; `data/processed/` is generated).
2. Copy the environment template and fill in the values:

```sh
cp .env.example .env
```

Then configure in `.env`:

- `PAYLOAD_SECRET` — generate with `openssl rand -hex 32`
  (the example file ships a development-only placeholder; change it for anything shared).
- `DATABASE_URL` — with Docker Compose keep `@db:5432`; for native host development
  change it to `@localhost:5432` (the Compose `db` publishes `127.0.0.1:5432`).
- `APP_URL` — public origin; `http://localhost:3000` for development.
- Demo credentials (`DEMO_*`) — development-only defaults are provided; the seed
  script validates them only when it runs.

All variables are documented in `.env.example`. Configuration is validated by
`src/server/config.ts` (Zod) at startup with actionable errors; optional AI
credentials never block startup.

## Development with Docker (primary)

```sh
docker compose up -d db          # PostgreSQL with health check
docker compose up -d app         # builds the dev image, installs deps, starts next dev
```

`make setup` wraps the documented first-time steps (create `.env` only if missing,
start the database, apply migrations, seed demo accounts); `make run` starts the
development stack (`docker compose up`).

First start may take a few minutes (image build + dependency volume initialization).
The app is then available at:

- Learner app: http://localhost:3000
- Payload admin: http://localhost:3000/admin

Apply the committed migrations and create the demo accounts (each `compose run`
starts its own one-off container, so this works while `app` runs detached):

```sh
docker compose run --rm app pnpm db:migrate
docker compose run --rm app pnpm db:seed
```

Useful commands (replace `pnpm <cmd>` as needed):

```sh
docker compose run --rm app pnpm install      # after changing dependencies
docker compose run --rm app pnpm add <pkg>    # updates package.json + lockfile on the host
docker compose run --rm app pnpm dev          # same as the default service command
docker compose run --rm app pnpm check        # lint + format + typecheck
docker compose down                           # stop; data persists in the db volume
docker compose build app                      # rebuild after Dockerfile changes
```

Source files are bind-mounted; hot reloading works. Dependencies live in the
`app_node_modules` volume — after changing dependencies run
`docker compose run --rm app pnpm install` so the volume matches the lockfile.

## Development without Docker (native)

Requires Node.js 24 LTS (Node.js ≥ 22.23.5 also works) and pnpm 10. Keep PostgreSQL
in Compose and point `DATABASE_URL` at `localhost`:

```sh
docker compose up -d db
pnpm install
pnpm db:migrate
pnpm db:seed
pnpm dev
```

## Database migrations

Payload is the single schema authority; migrations are the authoritative workflow
(`push: false`).

```sh
pnpm db:migrate            # apply committed migrations
pnpm db:migrate:status     # inspect status
pnpm db:migrate:create <name>  # generate a migration (requires running DB + updated collections)
pnpm generate:types        # regenerate src/payload-types.ts after collection changes
pnpm generate:importmap    # regenerate the admin import map
pnpm generate:all          # both of the above
pnpm db:reset              # drop and re-apply all migrations (development only)
```

Commit migrations, `payload-types.ts` and the import map together with collection
changes. CI validates that the committed generated artifacts are current.

## Demo accounts

There is no public registration, so every account comes from the seed script
(`scripts/seed.ts`, run with `pnpm db:seed`) or from an administrator in `/admin`.
The application never creates accounts on its own.

### Default accounts

| Account       | Email               | Password (development defaults) |
| ------------- | ------------------- | ------------------------------- |
| Administrator | `admin@example.com` | `DemoAdmin123!`                 |
| User          | `user@example.com`  | `DemoUser123!`                  |

Log in at http://localhost:3000/login (learner app) or http://localhost:3000/admin
(admin interface, administrator only).

### Configuration

The seed script reads these variables (defaults in `.env.example`):

| Variable                                   | Purpose                                          |
| ------------------------------------------ | ------------------------------------------------ |
| `DEMO_ACCOUNTS_ENABLED`                    | `true` to allow seeding; `false` makes it refuse |
| `DEMO_ADMIN_EMAIL` / `DEMO_ADMIN_PASSWORD` | administrator account                            |
| `DEMO_USER_EMAIL` / `DEMO_USER_PASSWORD`   | ordinary user account                            |

Emails must be valid and passwords at least 8 characters; the script stops with
an error naming the variable otherwise. The variables are only checked when the
seed runs, never at application startup.

### Seeding in development

The seed needs the migrations applied first; `make setup` does both:

```sh
make setup                                   # first time: .env, database, migrations, seed
docker compose run --rm app pnpm db:seed     # Docker, any time later
pnpm db:seed                                 # native development (reads .env)
```

### Seeding a production stack

`compose.prod.yaml` always sets `DEMO_ACCOUNTS_ENABLED=false`, ignoring `.env`, so
demo accounts can't be created by accident. To create them for a demo deployment,
opt in on the seed command:

```sh
docker compose -f compose.prod.yaml run --rm -e DEMO_ACCOUNTS_ENABLED=true init pnpm db:seed
```

The emails and passwords still come from `.env`; set non-default passwords before
seeding anything reachable by others.

### Behavior

- Idempotent: missing accounts are created; existing accounts keep their password.
- If an existing account has the wrong role, the role is corrected.
- To change a seeded password, use `/admin` (or reset the database in development
  with `pnpm db:reset`, then seed again). Editing `.env` alone does not change it.

## Payload admin

The admin interface lives at `/admin`, provided by Payload with the Czech and English
admin UI languages enabled. Collections: `users` (identity + role). Add new
collections under `src/collections/`, register them in `src/payload.config.ts`, then
run `pnpm generate:all` and create a migration.

The admin header (`src/components/admin/admin-header-actions.tsx`) has a "Back to
site" link. Payload's "Locale" dropdown switches both the edited content language
and the admin UI language (stored by Payload in the `payload-lng` cookie),
separately from the learner `NEXT_LOCALE`. The admin UI language can still be set
on its own in Account; it follows the dropdown only when the dropdown changes. The admin is not
wrapped in next-intl, so custom admin strings live in `src/i18n/admin-translations.ts`,
and collection/field labels use `{ en, cs }` objects. After adding an admin
component, run `pnpm generate:importmap`.

## Package scripts

| Script                                                                     | Purpose                                                |
| -------------------------------------------------------------------------- | ------------------------------------------------------ |
| `pnpm dev`                                                                 | Next.js development server                             |
| `pnpm build`                                                               | import map generation + production build               |
| `pnpm start`                                                               | start the production server (`next start`)             |
| `pnpm check`                                                               | ESLint + Prettier check + TypeScript                   |
| `pnpm lint` / `lint:fix`                                                   | ESLint                                                 |
| `pnpm format` / `format:check`                                             | Prettier                                               |
| `pnpm typecheck`                                                           | `tsc --noEmit`                                         |
| `pnpm generate:types` / `generate:importmap` / `generate:db-schema`        | Payload codegen                                        |
| `pnpm generate:all`                                                        | types + import map                                     |
| `pnpm db:migrate` / `db:migrate:create` / `db:migrate:status` / `db:reset` | migrations                                             |
| `pnpm db:seed`                                                             | idempotent demo seed (validates `DEMO_*` config)       |
| `pnpm ai:mock`                                                             | local OpenAI-compatible mock server for AI development |

## Code quality

- ESLint 9 flat config (`eslint.config.mjs`): Next.js core-web-vitals + TypeScript
  rules, `no-explicit-any` as an error.
- Prettier is the formatting source of truth (`.prettierrc`, `.prettierignore`).
- Husky pre-commit runs `lint-staged` (ESLint fix + Prettier on staged files).
  It requires host Node.js/pnpm; containers set `HUSKY=0`.
- CI (`.github/workflows/ci.yml`) builds the Dockerfile's `ci` target and runs:
  generated-artifact validation, `pnpm check`, and a production build. No secrets
  or database are required.

## Production

```sh
docker compose -f compose.prod.yaml up -d db
docker compose -f compose.prod.yaml run --rm init   # apply committed migrations
docker compose -f compose.prod.yaml up -d app       # runner image, port 3000
```

- Set real `PAYLOAD_SECRET`, `APP_URL` (public origin) and `POSTGRES_*` in `.env`.
  The `DATABASE_URL` used inside the stack is built by Compose from the `POSTGRES_*`
  values (host `db`); a `DATABASE_URL` set in `.env` has no effect for this stack.
- Demo accounts are always disabled in this stack, whatever `.env` says. To create
  them, see "Seeding a production stack" under [Demo accounts](#demo-accounts).
- HTTPS termination is expected from the deployment environment. The service worker
  and PWA installation require a secure context (HTTPS, or localhost for testing).
- Persistent media storage can later be added as a mounted volume (e.g. for
  `public/media`) without restructuring the app.

## Internationalization

- Shared locale source of truth: `src/i18n/config.ts` (`en`, `cs`; English default).
- UI strings: `src/messages/en.json` and `src/messages/cs.json` — keep both catalogs
  structurally identical; keys are typed from the English catalog.
- Locale selection is cookie-based (`NEXT_LOCALE`) via the language switcher;
  no locale-prefixed URLs.
- Editable multilingual content belongs in localized Payload fields (field-level
  opt-in), not in the message catalogs. Localized tRPC queries accept the locale as
  validated input so TanStack Query caches per-locale entries.

## AI configuration

Disabled by default (`AI_ENABLED=false`); the app builds and runs without it.

```dotenv
AI_ENABLED=true
AI_PROVIDER=openai            # or openai-compatible
AI_API_KEY=...                # required for "openai"
AI_BASE_URL=                  # required for "openai-compatible"
AI_MODEL=gpt-4o-mini
```

For local testing without external credentials: `pnpm ai:mock`, then set
`AI_PROVIDER=openai-compatible`, `AI_BASE_URL=http://localhost:8787/v1`.
`POST /api/chat` requires authentication, validates input and locale, enforces size
limits and returns a clear 503 when AI is not configured.

## Known limitations and intentional omissions

- No onboarding domain collections yet (missions, journeys, achievements…) — by design.
- No public registration, password recovery, email verification, OAuth/MFA.
- No conversation persistence, RAG, embeddings or agent orchestration.
- No uploads/Media collection yet (add one plus `sharp` when needed).
- No test framework yet; CI covers lint, types and build.
- The service worker caches `/_next/static/` (hashed assets), `/icons/` and
  `/manifest.webmanifest` only; nothing authenticated.
- Unauthorized users hitting `/admin` receive a server-side 307 redirect to
  `/admin/unauthorized`; all data access is additionally enforced by
  collection/field access control server-side.

## Team & members

- Team: TODO
- Members: TODO

## Data processing status (2026-12-03)

All 47 supplied files in `data/raw/` have been processed (4 exact duplicates removed).
`data/processed/` now contains topic summaries in `topics/`, app-ready media in `assets/`
(infographics, logos, photos, mockups, videos, audio) and an audio transcript in
`transcripts/`. See `data/processed/README.md` for the full index and method notes.
Raw files are never committed; `pipelines/` is reserved for the ingestion pipeline.

## Working with Git

- Commit and push regularly so the team can share and recover its work.
- Before committing, use `git status` and `git diff` to review changes. Check for secrets, raw data and generated files.
- Commit the code, configuration, prompts, dependency lock files and instructions needed to reproduce the project. Do not rely on local-only settings.
- Coordinate changes with teammates and pull their work regularly. Use branches and pull requests if they help the team.
- If a secret is committed, tell the organizers and revoke or rotate it. Removing it in a later commit does not remove it from Git history.

## Optional design resources

Teams may use these resources for inspiration or create their own design. Using them is not required for the hackathon. If official brand assets are used, follow their applicable usage guidelines.

- [Flow library](https://flow-library.skoda-auto.com/) - a design and component reference.
- [Skoda company logos](https://www.skoda-storyboard.com/en/company-logo/) - official logo assets.
- [Skoda brand guidelines](https://www.slideshare.net/slideshow/brand_guidelines_of_the_company_skoda_-pdf/282813079) - a public copy of the guidelines, including the primary colors:
  - Emerald Green: `#0E3A2F`
  - Electric Green: `#78FAAE`

## Submission

The last commit before Friday 4 December 2026 at 10:30 counts. Make the repository public or give the organizers access as collaborators. Their GitHub usernames are shared on Slack.

Before submission, clone the repository into an empty folder and follow this README to set up and run the project. Provide the Slack files and local environment values as described above.
