import 'dotenv/config'

/**
 * Shared test environment configuration.
 *
 * Used by the API tests, the Playwright config and the Playwright setup
 * project. Values come from the environment (or `.env`, loaded with dotenv)
 * and fall back to the documented development defaults from `.env.example`.
 */

/** Root URL of the running application under test. */
export const baseUrl = process.env.TEST_BASE_URL ?? 'http://localhost:3000'

/** `TEST_EXPECT_PRODUCTION=1` asserts production-shaped error responses (no stacks). */
export const expectProduction = process.env.TEST_EXPECT_PRODUCTION === '1'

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
