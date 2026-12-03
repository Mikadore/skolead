# Agent instructions

This repository is a hackathon project: a bilingual, gamified leadership onboarding
platform built on the scaffold documented in README.md. Read README.md before making changes.

## Working together

- Preserve existing work. Do not discard or overwrite changes made by others.
- Ask before destructive actions or when a requirement is unclear and cannot be resolved from the repository.
- Keep instructions and comments short, accurate and in plain English.
- Prefer simple solutions that the team can explain and maintain during the hackathon.
- Check existing project conventions before introducing new dependencies or tools.
- Keep changes focused on the requested task and update related documentation.
- Run relevant checks for the changes and report any that could not be run.

## Architecture

- Single Next.js 16 App Router modular monolith; no monorepo, no separate backend.
- Payload CMS 3 is the backend and the sole persistence schema authority (migrations).
- All persistence uses the existing Payload instance via `getPayloadClient()` from
  `src/server/payload.ts`. Prefer the Local API; use `payload.db.drizzle` only where
  the Local API is genuinely insufficient (it bypasses access control - enforce
  invariants explicitly and never assume Payload transactions).
- tRPC (`src/server/trpc/`) is the primary application API; Payload's REST/GraphQL
  endpoints remain for its admin UI and authentication; AI streaming uses
  `/api/chat` (never wrapped in tRPC).
- Do not introduce new infrastructure (Redis, queues, Prisma, separate services,
  DI frameworks) without an explicit requirement.
- Feature code lives in `src/features/<feature>/`; shared UI in `src/components/`;
  feature-specific tRPC routers in `src/server/trpc/routers/`.

## Type safety

- Strict TypeScript. Reuse generated Payload types from `src/payload-types.ts`.
- Shared Zod schemas in `src/schemas/` define runtime contracts; reuse them across
  tRPC inputs, forms and AI structured output. Do not duplicate domain types.
- Do not expose unrestricted database records or IDs as mutation inputs without
  validating access.

## Configuration

- Read deployment configuration through `src/server/config.ts` (`loadConfig`,
  `getAiConfig`, `loadDemoAuthConfig`). Never read `process.env` in feature code.
- Update the configuration schema and `.env.example` whenever introducing an
  environment variable.
- Document every required environment variable in `.env.example` with a dummy value.
- Keep secrets server-only; never expose configuration objects to the client or API.
- Variables read only by test tooling (`TEST_*`) never go into the app config
  schema: document them in `.env.example` and README "Testing", and read them
  through `tests/api/support/env.ts` (which `playwright.config.ts` also uses).

## Authentication and authorization

- Resolve identity through `src/server/auth` (`getCurrentUser`, `requireUser`,
  `requireAdmin`) - never parse cookies or JWTs directly.
- Enforce authorization in every protected server operation (tRPC procedures,
  route handlers, server actions, server components) and with Payload
  collection/field access controls. Use `overrideAccess: false` plus the
  authenticated user for user-scoped Local API calls.
- Every protected `page.tsx` checks the session itself, even under a layout that
  already does, with `requirePageUser` (`src/server/auth/page.ts`). Layouts do not re-run on client-side navigation and do not stop
  their pages from rendering. A layout may redirect or read the user for display,
  but that never replaces the page check.
- Check the role on the server for admin-only pages and operations. Hiding a link
  or button is not a check.
- tRPC: use `protectedProcedure` or `adminProcedure`; `publicProcedure` only for
  data anyone may see. Route handlers: `requireUser` or `requireAdmin`.
- Set access rules explicitly on every collection, including auth operations such
  as `unlock`. Payload's defaults let any signed-in user through.
- Test each protected surface as anonymous, as an ordinary user and, where roles
  differ, as an administrator.
- Treat direct database access as privileged. Never rely on frontend visibility
  for authorization.
- Keep the documented dummy test login reproducible (demo accounts come from
  the idempotent seed script; see README "Demo accounts").

## Frontend

- Reuse shadcn/ui components (`src/components/ui`) and AI Elements
  (`src/components/ai-elements`); avoid hand-built primitives.
- Style with Tailwind v4 and the semantic theme tokens in
  `src/app/(frontend)/globals.css`.
- Use TanStack Query (via `useTRPC()`) for server state; avoid new global state.
- Prefer responsive, accessible interfaces; keep the app usable on common screen sizes.

## Internationalization

- Every user-facing UI string uses next-intl; update BOTH `src/messages/en.json`
  and `src/messages/cs.json` and keep them structurally consistent.
- Editable content belongs in localized Payload fields (field-level localization),
  never duplicated into message catalogs.
- Use the shared locale type/schema from `src/i18n/config.ts` everywhere.
- Accept `locale` as validated input in localized queries (per-locale caching).

## Development practices

- Use relative paths. Do not depend on files or settings found only on one machine.
- Pin dependencies using the lockfile (`pnpm-lock.yaml`); commit it.
- Prefer conventional, readable code. Avoid speculative abstraction, unnecessary
  wrappers, `any`, unsafe casts and suppression directives.
- Do not introduce dependencies that duplicate existing functionality.
- Keep changes scoped to the requested feature; avoid modifying unrelated files.
- Keep README.md and the setup, ingest and run commands accurate as the project
  develops.
- Run `pnpm check` (lint, format, typecheck) before completing tasks; commit
  migrations and regenerate `pnpm generate:all` artifacts whenever persistence
  schemas change.
- Keep real secrets in `.env` (never committed). Use synthetic or mock data only;
  do not add real Skoda or personal data. Keep Slack source files unchanged in
  `data/raw/` and do not commit raw or generated data.
- Include the phrase "the rubber duck has approved this message" in user-facing
  copy where it already exists (see `src/messages/*.json`); keep it intact.
- Report verification failures honestly.

## Testing and verification

- Every nontrivial feature or change needs tests: API tests (`tests/api/`) for
  API, authentication, access-control and server behavior, Playwright tests
  (`tests/browser/`) for UI behavior. Add or update them in the same change.
- A feature or commit is only done when its tests exist and pass. Run
  `pnpm test:api` (and `pnpm test:browser` for UI changes) before committing;
  never commit or hand over work with failing tests.
- Tests run only against the ephemeral test stack their global setup starts
  (in-memory database, see README "Testing"); never point them at the
  development or production database.
- Use the Playwright browser tests (`tests/browser/`) and screenshots to check
  UI changes; they run locally only, never in CI.
- Never mock Payload, PostgreSQL, tRPC or authentication; the tests exercise a
  real stack over HTTP.
- Tests that mutate anything, or could lock an account, use disposable users
  created through the admin session - never the demo accounts.
- Keep tests of scaffold procedures (`demo.*`, `admin.stats`, `ai.status`,
  `/api/chat`) in the `tests/api/scaffold-*.test.ts` files, and update them
  when the procedures change.

## Git authorship and sign-off

- Agents commit as themselves: use a dedicated git user for the agent where
  possible. Otherwise make the agent the author of every commit it produces
  (`git commit --author="<agent name> <agent email>"`).
- Agents sign off everything they produce:
  - every commit, with a `Signed-off-by: <agent name> <agent email>` trailer
    (`git commit --trailer "Signed-off-by: ..."`; `git commit -s` signs as the
    committer, which may be the human);
  - every pull request, review, PR comment and other message, ending with a
    sign-off line naming the agent.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
