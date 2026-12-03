import 'dotenv/config'

/**
 * Shared test environment configuration.
 *
 * Used by the API tests, the Playwright config and the shared global setup.
 * Values come from the environment (or `.env`, loaded with dotenv; the test
 * stack seeds its demo accounts from the same file) and fall back to the
 * documented development defaults from `.env.example`.
 */

/**
 * Root URL of the ephemeral test stack started by tests/global-setup.ts. Fixed
 * on purpose: the tests never target another stack or database. Keep it in
 * sync with the app port in compose.test-stack.yaml.
 */
export const baseUrl = 'http://localhost:3100'

/** `TEST_KEEP_STACK=1` leaves the test stack running after the run (debugging, CI logs). */
export const keepStack = process.env.TEST_KEEP_STACK === '1'

/** `TEST_PROFILE=1` prints stack setup and teardown phase timings. */
export const profileTestRun = process.env.TEST_PROFILE === '1'

/**
 * Demo account credentials, read from the same variables `pnpm db:seed` uses.
 * Never send wrong passwords to these accounts: Payload locks accounts after
 * repeated failed logins. Tests that must fail a login use disposable users.
 */
export const demoAccounts = {
  user: {
    email: process.env.DEMO_USER_EMAIL ?? 'user@example.com',
    password: process.env.DEMO_USER_PASSWORD ?? 'DemoUser123!',
  },
  admin: {
    email: process.env.DEMO_ADMIN_EMAIL ?? 'admin@example.com',
    password: process.env.DEMO_ADMIN_PASSWORD ?? 'DemoAdmin123!',
  },
} as const

/**
 * Payload's collection auth defaults (node_modules/payload/dist/collections/
 * config/defaults.js): `maxLoginAttempts: 5`, `lockTime: 600_000` ms. The
 * users collection does not override them.
 */
export const payloadAuthDefaults = {
  maxLoginAttempts: 5,
  lockTimeMs: 600_000,
} as const
