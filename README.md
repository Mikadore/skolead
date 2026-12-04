# IMPORTANT TODO

Pages and navigation are being redone. These gaps are known and accepted **for now**,
and must be resolved as part of that work:

- **No link from `/home` back to `/`.** The sidebar brand links to `/home`, and
  `(app)` pages have no header.
- **No link to `/admin` from `(app)` pages.** Administrators open `/admin` by URL
  or from the header on `(site)` pages.

# ŠkoLead — hackathon project

A bilingual (English/Czech), gamified leadership onboarding platform. This repository
contains a single Next.js modular monolith with Payload CMS, tRPC, PostgreSQL,
Docker-based development and CI, plus a localized knowledge base.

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
  Inside `(frontend)`, `(site)` pages (landing, sign in, chat) use the top header,
  and `(app)` pages (e.g. `/home`) require a session and use the shared sidebar
  (`src/components/layout/app-shell.tsx` and `app-sidebar.tsx`).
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
If startup fails with `EAI_AGAIN` while fetching from `registry.npmjs.org`, Docker
cannot resolve the package registry. Restore Docker network/DNS access, then sync
the dependency volume and restart the app:

```sh
docker compose run --rm --no-deps app pnpm install --frozen-lockfile
docker compose up -d app
```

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

### Production accounts

Production seeds demo accounts during each successful deployment from GitHub
production environment secrets. `DEMO_ACCOUNTS_ENABLED` is enabled only for that
one seed command. The seed is idempotent and never resets an existing password;
changing a GitHub secret later has no effect on an existing account. Change an
existing password in `/admin`. See [Production](#production) for setup and secret
details.

### Knowledge base content

The seed also loads the demo knowledge base (5 topics, 36 articles, images and one
video) from `src/content/knowledge-base/`; see the README there for the file layout.
It creates missing topics, articles and media, and backfills metadata on existing
seeded records. After editing the files, run `pnpm db:seed --refresh-knowledge-base`
to overwrite seeded records. All content is synthetic: Škoda-internal tools, links
and limits are placeholders. In production the `migrate` service mounts the `media`
volume so seeded uploads are served by the app.

### Lessons

Lessons are the gamified part. Each one is a `lessons` record that
`/lessons/<slug or id>` plays. The seed loads two from `src/content/lessons/`
(`approvals-101`, `company-holiday`); see the README there. The Learn navigation
opens `/learn`, which lists available lessons in the current language.

Editors build a lesson in `/admin` from step blocks: overview, video, reading,
multiple choice, true or false, matching, sorting and final recap. Correct
answers are entered directly (tick the option, write the pairs, put items in
their group). Texts are localized; the structure is shared by both languages, so
add or reorder steps once and then translate. Video steps take an uploaded video
and cover image per language (Czech falls back to English); external video links
are not supported. "Preview" opens the saved lesson. Click the name next to a step's type to
rename its row.

The player (`src/features/lesson/`) checks answers and keeps step progress in
the browser's `localStorage`, per user and lesson. Editing a lesson resets that
progress. The company holiday lesson also shares its completion summary and one
follow-up action through `src/features/journey/use-holiday-journey.ts`. That
state is browser-local, keyed by user and lesson, and survives navigation and
refresh in the same browser. A lesson version change resets completion for the
new version; an accepted or completed follow-up remains intact.

The holiday follow-up is “Confirm on-call people and handovers.” Its state moves
from locked to suggested when the lesson completes, then to accepted and done.
Lesson outcomes are stored in that browser record only; they are not sent to or
stored on the server. The result screen's streak is a placeholder and its tasks
are not created in any timeline.

### Behavior

- Idempotent: missing accounts are created; existing accounts keep their password.
- If an existing account has the wrong role, the role is corrected.
- To change a seeded password, use `/admin` (or reset the database in development
  with `pnpm db:reset`, then seed again). Editing `.env` alone does not change it.

## Enforcing authentication

An `(app)` or `(site)` layout is not a security boundary: layouts do not re-run on
client-side navigation. Check access in every protected page, procedure, route
handler and server action. The full rules are in
[AGENTS.md](AGENTS.md#authentication-and-authorization).

## Payload admin

The admin interface lives at `/admin`, provided by Payload with the Czech and English
admin UI languages enabled. Its text size scales from 15px to 18px with viewport width,
and rem-based spacing scales with it. The override targets Payload's themed HTML root,
so the learner app's text scale is unchanged. Collections include `users` (identity + role), `media`,
`knowledge-topics`, `articles` and `lessons`. Add new
collections under `src/collections/`, register them in `src/payload.config.ts`, then
run `pnpm generate:all` and create a migration. Knowledge base topics and articles
are edited in `/admin`; select the content locale before editing localized fields.
Upload images and videos under Media, then embed an image in an article body with
Markdown such as `![team workshop](/content/workshop.webp)`. Select an uploaded video
in the article's Overview video field. Link to another article with
`/knowledge-base/<slug>`. Each article also has a content type (lesson, document,
presentation, link, tool), a source, and localized **keywords** and **questions
this answers**: knowledge base search uses them, and they are meant as the index
for the AI assistant. Tool articles carry a launch URL and access instructions
and are listed on `/knowledge-base/tools`. Uploads are limited to 100 MB. In production,
uploads live in the Docker `media` volume and are not included in the PostgreSQL-only
database backup. Keep videos below 100 MB: Cloudflare Tunnel plans below Business
commonly cap request bodies there, and the largest local video is 96 MB.

The dashboard shows an **AI status** card (`src/components/admin/ai-status-overview.tsx`)
with provider health and routing controls (administrator only). The persisted
preferences live in the `ai-routing` global (`src/globals/AiRouting.ts`).

The admin header (`src/components/admin/admin-header-actions.tsx`) has a "Back to
site" link. Payload's "Locale" dropdown switches both the edited content language
and the admin UI language (stored by Payload in the `payload-lng` cookie),
separately from the learner `NEXT_LOCALE`. The admin UI language can still be set
on its own in Account; it follows the dropdown only when the dropdown changes. The admin is not
wrapped in next-intl, so custom admin strings live in `src/i18n/admin-translations.ts`,
and collection/field labels use `{ en, cs }` objects. After adding an admin
component, run `pnpm generate:importmap`.

## Package scripts

| Script                                                                      | Purpose                                             |
| --------------------------------------------------------------------------- | --------------------------------------------------- |
| `pnpm dev`                                                                  | Next.js development server                          |
| `pnpm build`                                                                | import map generation + production build            |
| `pnpm start`                                                                | start the production server (`next start`)          |
| `pnpm check`                                                                | ESLint + Prettier check + TypeScript                |
| `pnpm lint` / `lint:fix`                                                    | ESLint                                              |
| `pnpm format` / `format:check`                                              | Prettier                                            |
| `pnpm typecheck`                                                            | `tsc --noEmit`                                      |
| `pnpm generate:types` / `generate:importmap` / `generate:db-schema`         | Payload codegen                                     |
| `pnpm generate:all`                                                         | types + import map                                  |
| `pnpm db:migrate` / `db:migrate:create` / `db:migrate:status` / `db:reset`  | migrations                                          |
| `pnpm db:seed`                                                              | idempotent demo seed (validates `DEMO_*` config)    |
| `pnpm test:api` / `test:api:watch`                                          | Vitest API tests on an ephemeral stack (watch mode) |
| `pnpm profile:api`                                                          | Profile API test setup and slowest tests            |
| `pnpm ai:smoke`                                                             | AI provider probes + routed generation smoke test   |
| `pnpm test:browser`                                                         | Playwright browser tests (all projects, local only) |
| `pnpm test:browser:desktop` / `test:browser:mobile` / `test:browser:webkit` | Playwright, one project each                        |
| `pnpm test:browser:install`                                                 | install Playwright browsers (chromium + webkit)     |
| `pnpm test:browser:report`                                                  | open the Playwright HTML report                     |

## Code quality

- ESLint 9 flat config (`eslint.config.mjs`): Next.js core-web-vitals + TypeScript
  rules, `no-explicit-any` as an error.
- Prettier is the formatting source of truth (`.prettierrc`, `.prettierignore`).
- Husky pre-commit runs `lint-staged` (ESLint fix + Prettier on staged files).
  It requires host Node.js/pnpm; containers set `HUSKY=0`.
- CI (`.github/workflows/ci.yml`) runs quality checks and API tests on pull
  requests and pushes. On pushes to `main`, it also publishes an image tagged by
  commit SHA and deploys its digest through the GitHub `production` environment:
  - **Lint, types and production build** — builds the Dockerfile's `ci` target and
    runs generated-artifact validation, `pnpm check` (which also covers the test
    sources), a production build, and the infra Ruff, mypy and pytest checks. No
    deployment secrets or database are required.
  - **API tests** — run concurrently with the rest of the pipeline and never
    gate publishing or deployment: `pnpm test:api` against the host-native
    ephemeral test stack (see [Testing](#testing)). Browser tests never run in
    CI.
  - **Publish and deploy** — only on `main`, and as soon as the quality job
    succeeds; publishes the runner image to GHCR under the commit SHA, then
    deploys the published digest. Pull requests never publish or deploy.

## Testing

Testing happens in two layers. Both drive a real application stack (Payload,
PostgreSQL and Next.js) over HTTP. Chat tests use the test-only AI mock described
below; the application services and persistence layer are real.

| Layer                             | Tool       | Runs                                      |
| --------------------------------- | ---------- | ----------------------------------------- |
| API tests in `tests/api/`         | Vitest     | locally and in CI (job `API tests`)       |
| Browser tests in `tests/browser/` | Playwright | on developers' machines only, never in CI |

### The ephemeral test stack

The tests never use the development (or any other existing) database. Every
`pnpm test:api` and `pnpm test:browser` run starts its own stack in global
setup (`tests/global-setup.ts`) and removes it afterwards. The default stack
mode runs fully in Docker:

- a separate Compose project, `leadership-journey-test`
  (`compose.prod.yaml` + `compose.test.yaml` + `compose.test-stack.yaml`);
- the runner image built locally from the current source, so tests exercise the
  production migration service and error responses
  carry no stack traces;
- PostgreSQL in memory (tmpfs, no volume), migrated and seeded with the
  [demo accounts](#demo-accounts) from `.env` on every run;
- the mock AI (`compose.test.yaml`), never a real provider;
- a GitHub Actions-only Compose override for the BuildKit layer cache;
- the app on `http://localhost:3100`, so a development stack on port 3000 can
  keep running alongside.

Requirements: Docker with Compose and a `.env` (copied from `.env.example`).
The first run builds the images and takes a few minutes; later runs reuse
Docker's build cache, including Next.js build cache. GitHub Actions also imports
and exports BuildKit layers through its cache backend. Set `TEST_KEEP_STACK=1`
to keep the test stack running after a run (for example to inspect its logs);
the next run replaces it anyway.

The test app image starts a small HTTP server from `tests/mock-ai/` alongside
Next.js. It streams a fixed chat response, exists only in the ephemeral test
image, and keeps chat tests from contacting an external AI provider. Production
and development app images do not contain or start it.

### Host-native test stack (opt-in)

`TEST_HOST_STACK=1` runs the same suite without building the Docker app image,
which is what CI does (see below). Next.js and the mock AI run directly on the
host; Docker only provides a disposable PostgreSQL database:

- the app is built with `pnpm build` and served by `next start` on a free
  loopback port (recorded in `TEST_APP_PORT`; preset it to pin one), and the
  mock AI from `tests/mock-ai/` runs on another free port wired to the app
  through `AI_BASE_URL`. Random ports keep the tests clear of anything else
  running on the machine - a foreign listener on the mock's default 8787
  cannot answer the tests instead;
- the database is the same in-memory PostgreSQL container as the Docker stack
  (`leadership-journey-test` Compose project), published on the dedicated
  loopback port 5433 by `compose.test-host.yaml`;
- migrations and seeding run on the host (`pnpm db:migrate`, `pnpm db:seed`)
  against that database. Its connection URL is always constructed from
  `POSTGRES_*` and port 5433 - never from the development `DATABASE_URL` - so
  the development database cannot be touched;
- teardown stops the app and mock processes and removes the database container
  and Compose project after the run (`TEST_KEEP_STACK=1` keeps everything
  alive, as in CI). App and mock output is appended to
  `test-results/stack-app.log` and `test-results/stack-mock.log` for
  debugging.

A crashed run can leave the host processes behind (they are not managed by
Compose); kill them before the next run. The browser tests share the same
global setup and can opt in the same way.

### Running the tests

```sh
pnpm test:api            # all API tests (Vitest run mode)
TEST_HOST_STACK=1 pnpm test:api   # same suite on the host-native stack
pnpm test:api:watch      # watch mode (the stack is built once per session)
pnpm profile:api         # time stack phases and list slowest API tests

pnpm test:browser        # all Playwright projects (setup + 3 browsers)
pnpm test:browser:desktop
pnpm test:browser:mobile
pnpm test:browser:webkit
pnpm test:browser:install   # one-time browser install (chromium + webkit)
pnpm test:browser:report    # open the HTML report after a run
```

Watch mode serves the image built when the session started; restart it after
changing application code.

`pnpm profile:api` runs the API suite and reports overall wall time, stack
setup/teardown phases, and the slowest test files and individual tests. It uses
`TEST_PROFILE=1` internally; set `TEST_KEEP_STACK=1` separately when retaining
the stack for inspection.

### Rules the tests follow

We are time-constrained, so tests are a basic sanity check of the main path. Do not
spend significant time on full coverage or keeping every test in the codebase passing;
report verification failures honestly.

- Tests that mutate anything, or could lock an account, create their own
  **disposable users** (`test-<uuid>@example.com`) through the admin session
  and delete them again in `afterAll`. The demo accounts are never used for
  failing logins or mutations — Payload locks accounts after 5 failed logins.
- Tests only ever run against the ephemeral test stack; never point them at the
  development or production database.
- Tests of scaffold procedures (`demo.*`, `admin.stats`, `ai.status`,
  `/api/chat`) live in `tests/api/scaffold-*.test.ts` and must be updated when
  those procedures change; auth, access control, health, locale and chat
  contract tests are long-lived.

### Playwright for interactive checks

The browser tests are a developer tool for checking UI behavior against the
ephemeral test stack (they sign in the demo accounts and reuse the session
cookie through the `setup` project). `codegen` and `screenshot` below are
interactive tools that only read pages, so they target your development stack:

```sh
pnpm test:browser:desktop                 # the usual quick check
pnpm exec playwright test --headed        # watch the browser
pnpm exec playwright test --ui            # interactive UI mode
pnpm exec playwright codegen http://localhost:3000   # record a test
pnpm test:browser:report                  # HTML report (also opens traces)
pnpm exec playwright show-trace <trace.zip>          # failure trace from test-results/
```

One-off screenshots without writing a test:

```sh
pnpm exec playwright screenshot --device="iPhone 15" http://localhost:3000 shot.png
```

## Production

Production uses one GHCR image per commit. GitHub Actions publishes
`ghcr.io/mikadore/skolead:<commit-sha>`, captures its registry digest, and deploys
that digest to the VPS. The image contains the standalone Next.js server at `/app`
and Payload migration/seed dependencies at `/ops`. `compose.prod.yaml` is the only
production Compose file. The app binds to `127.0.0.1:18100`, and the Cloudflare
Tunnel route for `skolead.mikadore.dev` should target `http://localhost:18100`.
PostgreSQL has no published port and uses the externally managed volume
`skolead_postgres_data`.

### One-time GitHub and tunnel setup

1. Create a GitHub Actions environment named `production` and add the secrets in
   the table below. `GITHUB_TOKEN` is supplied automatically by Actions.
2. Add the public half of the deployment SSH key to `skoda`'s
   `~/.ssh/authorized_keys` on the VPS. The private key stays in the GitHub
   environment secret `SSH_KEY`.
3. Configure the Cloudflare Tunnel hostname `skolead.mikadore.dev` to point to
   `http://localhost:18100`.
4. Run first-time setup from `infra/` as the local deployment operator:

   ```sh
   export DEPLOY_HOST=<public-ip-or-dns>
   export SSH_KEY_PATH="$HOME/.ssh/CONTABO_SKODA.key"
   uv run pyinfra inventory.py setup.py
   ```

   Setup requires the remote SSH user to be `skoda`, in the `docker` group, with
   Docker Compose installed. It installs nothing. Run it again to check that the
   host files are already current.

### Settings

| Setting                                                               | Source                                                 | Purpose                                                                                                                 |
| --------------------------------------------------------------------- | ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| `SSH_KEY`                                                             | GitHub `production` secret                             | Private SSH key used by the deploy job. Its public key must be in `skoda`'s `authorized_keys`.                          |
| `DEPLOY_HOST`                                                         | GitHub `production` secret and local setup environment | Public VPS IP address or DNS name.                                                                                      |
| `DEMO_ADMIN_PASSWORD`                                                 | GitHub `production` secret                             | Demo administrator password; at least 8 characters.                                                                     |
| `DEMO_USER_PASSWORD`                                                  | GitHub `production` secret                             | Demo user password; at least 8 characters.                                                                              |
| `GITHUB_TOKEN`                                                        | Automatic GitHub Actions token                         | Package read access during deploy; package write access during publish.                                                 |
| `SSH_KEY_PATH`                                                        | Local environment / deploy job temporary file          | Path to the private SSH key. Actions writes `SSH_KEY` to a mode-0600 temporary file.                                    |
| `IMAGE_DIGEST`                                                        | Publish job output                                     | Required immutable `sha256:<64 lowercase hex>` digest for deployment.                                                   |
| `GHCR_USER`                                                           | `github.actor` in Actions                              | GHCR login name; not a secret.                                                                                          |
| `APP_URL`                                                             | `infra/config.py` default                              | `https://skolead.mikadore.dev`.                                                                                         |
| `APP_PORT`                                                            | `infra/config.py` default / Compose variable           | Loopback host port `18100`.                                                                                             |
| `user`, `app_dir`                                                     | `infra/config.py` defaults                             | SSH user `skoda` and server directory `/srv/apps/skolead`.                                                              |
| `APP_IMAGE_REPOSITORY`                                                | `infra/config.py` default / Compose variable           | `ghcr.io/mikadore/skolead`; temporarily overridden for the loopback-registry check.                                     |
| `POSTGRES_VOLUME_NAME`                                                | `infra/config.py` default / Compose variable           | External Docker volume `skolead_postgres_data`.                                                                         |
| `APP_IMAGE_DIGEST`                                                    | `IMAGE_DIGEST` input / `release.env`                   | Compose image digest; required and recorded after a successful health check.                                            |
| `DEMO_ADMIN_EMAIL`, `DEMO_USER_EMAIL`                                 | `infra/config.py` defaults                             | `admin@example.com` and `user@example.com`.                                                                             |
| `GROQ_API_KEY`, `GEMINI_API_KEY`, `OPENROUTER_API_KEY`                | GitHub `production` secret / `infra/config.py`         | Optional AI credentials, rendered into the server-side `ai.env` (mode `0600`). Absent keys only disable their provider. |
| `ai.env`                                                              | Rendered by setup and deploy                           | Server-only AI credentials; rewritten on every run so rotation propagates.                                              |
| `DEMO_ACCOUNTS_ENABLED`                                               | `migrate` Compose command                              | Defaults to `false`; deployment sets it to `true` only for the one seed run.                                            |
| `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `PAYLOAD_SECRET` | Generated once in server `secrets.env`                 | Database and Payload runtime secrets. The file is mode `0600` and setup never replaces it.                              |
| `release.env`                                                         | Written by a successful deploy                         | Active `APP_IMAGE_DIGEST`; updated only after the new app passes its health check.                                      |
| `seed.env`, `.deploy.token`, `.deploy.env`                            | Uploaded temporarily by deploy                         | One-run seed credentials, GHCR token, and digest/login name. Removed by the deploy script trap.                         |

The config defaults live in [`infra/config.py`](infra/config.py). Compose requires
`POSTGRES_*` values and constructs the internal `DATABASE_URL` for the app and
migration service. Do not copy development `.env.example` database credentials to
the server. The first-time setup generates `secrets.env` once and preserves it on
later setup and deploy runs.

### Deploy, backup, restore and rollback

On a push to `main`, Actions waits for quality and API tests, publishes the image,
then runs `uv run pyinfra --yes inventory.py deploy.py` in the `production`
environment. `--yes` lets the noninteractive runner execute the planned changes.
The deploy pulls the GHCR image by digest, waits for PostgreSQL, takes and verifies
a database backup, applies Payload migrations, seeds the demo accounts, and waits
for `/api/health` to report `database: reachable`. A migration failure leaves the
existing app container running. A failed app health check fails the job and prints
recent app logs. There is no automatic rollback.

Run a manual backup or restore on the VPS from `/srv/apps/skolead`:

```sh
./backup.sh
./restore.sh backups/<timestamp>.dump       # asks for confirmation
./restore.sh --yes backups/<timestamp>.dump  # explicit confirmation
```

Backups are timestamped, compressed with `pg_dump -Fc`, verified with
`pg_restore --list`, and atomically written under `backups/` (directory mode
`0700`, dump mode `0600`). There is no scheduled pruning or off-site copy.

To roll back the app image, deploy a previously published digest with the same
infra command and deployment secrets, setting `IMAGE_DIGEST` to that digest. The
migration history must remain compatible with the restored image; database
rollback is a separate, confirmed restore operation.

The later read-only public demo account is not part of this deployment. It needs a
new role and corresponding server-side access rules before it can be exposed.

The service worker and PWA installation require HTTPS (or localhost for testing).
Uploaded knowledge base media is stored in the persistent Docker `media` volume. The
PostgreSQL backup does not include that volume; back up media separately if required.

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

AI turns on automatically when at least one provider credential is present, and
`AI_ENABLED=false` is the only hard off switch. Missing credentials disable
only their own provider, and AI problems never prevent application startup.
The test stack uses the OpenAI-compatible mock (`compose.test.yaml`) instead
of real providers.

```dotenv
AI_ENABLED=              # unset = automatic (on when a credential exists)
GEMINI_API_KEY=...       # Google AI Studio key
GROQ_API_KEY=...
OPENROUTER_API_KEY=...
# Optional per-provider model overrides (free-tier defaults are built in):
GEMINI_MODEL=
GROQ_MODEL=
OPENROUTER_MODEL=
# Existing OpenAI-compatible provider (local inference, the mock server);
# AI_BASE_URL is required for it, AI_API_KEY is optional:
AI_PROVIDER=openai-compatible
AI_API_KEY=
AI_BASE_URL=
AI_MODEL=
```

### Providers and default attempt order

| #   | Candidate ID                       | Provider          | Default model                            |
| --- | ---------------------------------- | ----------------- | ---------------------------------------- |
| 1   | `gemini-flash-lite`                | Google Gemini     | `gemini-3.5-flash-lite`                  |
| 2   | `gemini-flash`                     | Google Gemini     | `gemini-flash-latest`                    |
| 3   | `groq-gpt-oss-120b`                | Groq              | `openai/gpt-oss-120b`                    |
| 4   | `openrouter-nemotron-3-ultra-free` | OpenRouter        | `nvidia/nemotron-3-ultra-550b-a55b:free` |
| 5   | `openai-compatible`                | OpenAI-compatible | `AI_MODEL` or `default`                  |

Setting `GEMINI_MODEL` replaces both Gemini candidates with a single one, and
`OPENROUTER_MODEL` replaces the free-model allowlist with a single custom
candidate. Each allowlisted model is its own candidate with its own health
state and admin ordering; keep only models that pass the real tool-call check
in `pnpm ai:smoke` (the script prints which entries to remove — as of
2026-12-04 `google/gemma-4-31b-it:free` failed it and was removed).

Administrators can reorder, enable/disable and recheck candidates on the
**AI status** card on the Payload admin dashboard (`/admin`); preferences
persist in the `ai-routing` global and apply immediately. Stored preferences
that reference removed candidate ids are skipped. Health is probed with real
inference at server startup and refreshed by actual requests, with a short
cooldown after failures.

Every candidate also declares hand-maintained capabilities in
`src/server/ai/registry.ts`: `contextWindow`, `maxRequestTokens` (the
practical per-request cap, e.g. a free-tier tokens-per-minute limit — every
tool step resends the context, so it applies per step) and `tools`. Requests
can state requirements (`getAiModel({ requirements: { tools: true } })`) and
are then routed only through candidates that meet them; `getModelLimits`
returns the smallest limits among the candidates that can be tried so request
budgets never overflow the candidate that actually answers. When no candidate
qualifies for tools, features run without them.

### The context API (`src/server/ai/context/`)

Features describe what the model may know in a **context profile**, and
`prepareContext` turns it into `streamText`/`generateText` options:

```ts
import { getAiModel } from '@/server/ai'
import { prepareContext } from '@/server/ai/context/prepare'
import { assistantChatProfile } from '@/features/assistant/profile'

const prepared = await prepareContext(
  assistantChatProfile(locale),
  { user, locale }, // access scope for every source read
  { messages }, // or { input: 'one-off prompt' } for structured generation
)

const result = streamText({
  model: await getAiModel(prepared.tools ? { requirements: { tools: true } } : undefined),
  system: prepared.instructions,
  messages: prepared.messages,
  ...prepared, // tools, stopWhen, prepareStep, maxOutputTokens
})
```

`prepareContext` fills the token budget in order — pinned documents, source
summaries, then automatic search results by priority — trims the oldest
history while always keeping the latest user message, and delimits retrieved
text as reference material so it can never act as instructions. When tools
are available, the model can also call the two generic tools
`searchKnowledge({ query, source? })` and `readDocument({ source, id, offset? })`,
which share one per-request result budget; the last step always answers
without tools.

**Adding a source or profile** (no core changes needed):

1. Implement `ContextSource` (`src/server/ai/context/types.ts`): `id`,
   `description`, `search`, `get`, optional `summarize`. Enforce access with
   `overrideAccess: false` and the requesting user.
2. List the source in a `ContextProfile` with `auto`, `tools` and a
   `priority` — see `src/features/assistant/profile.ts` for the chat
   profile.
3. Build the context with `prepareContext` in the feature's server code.

### Using AI in features

All AI features share one server-side entry point (`src/server/ai/`). Get a
routed model and pass it to any standard AI SDK function - provider
selection, health checks and fallback are handled automatically:

```ts
import { generateText, Output, streamText } from 'ai'
import { z } from 'zod'
import { getAiModel } from '@/server/ai'

// Text generation (falls back through the configured providers).
const { text } = await generateText({
  model: await getAiModel(),
  prompt: 'Summarize this mission…',
})

// Streaming.
const stream = streamText({ model: await getAiModel(), prompt: '…' })

// Structured output with a Zod schema.
const { output } = await generateText({
  model: await getAiModel(),
  output: Output.object({ schema: z.object({ title: z.string() }) }),
  prompt: '…',
})
```

`getAiModel()` throws `AiNotConfiguredError` when AI is disabled or nothing
is configured and `AiUnavailableError` when every provider fails. Verify your
setup without starting the app with `pnpm ai:smoke` (it also checks tool-call
support per candidate).

`POST /api/chat` remains the streaming chat endpoint: authentication, input
validation, size limits and locale handling are unchanged, and it returns a
clear 503 when AI is unavailable. The chat is knowledge-aware: it retrieves
knowledge base articles automatically, can search and read them through
tools, reports consulted sources and the answering model under each answer,
and labels answers that used no sources as general knowledge.

## Known limitations and intentional omissions

- Lessons exist, but there are no journeys, achievements or stored progress yet.
- No public registration, password recovery, email verification, OAuth/MFA.
- No conversation persistence, agent orchestration, embeddings or vector search:
  AI retrieval is purely lexical (title/keyword/question weights, diacritic
  folding, prefix matching) and context is assembled per request, never stored.
- Knowledge base image illustrations are bundled from the processed onboarding assets;
  raw videos and source files are not copied into the database.
- The knowledge base has localized article keyword metadata and a simple lexical
  lookup that provides relevant excerpts to the AI chat. It does not use embeddings.
- The Microsoft 365 inspired Tools articles are placeholders, not confirmed internal
  Škoda access instructions.
- The service worker caches `/_next/static/` (hashed assets), `/icons/` and
  `/manifest.webmanifest` only; nothing authenticated.
- Unauthorized users hitting `/admin` receive a server-side 307 redirect to
  `/admin/unauthorized`; all data access is additionally enforced by
  collection/field access control server-side.

## Team & members

- Team: Tare’s Bros
- Members: Hai Nam Dinh, Borna Bošnjak, Emil Meissner, Peter Čellár, Tatiana Rebrošová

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
