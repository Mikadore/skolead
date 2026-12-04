import 'dotenv/config'

import { createServer } from 'node:net'

/**
 * Shared test environment configuration.
 *
 * Used by the API tests, the Playwright config and the shared global setup.
 * Values come from the environment (or `.env`, loaded with dotenv; the test
 * stack seeds its demo accounts from the same file) and fall back to the
 * documented development defaults from `.env.example`.
 */

/**
 * Host port of the ephemeral test application, and the root URL built from it.
 *
 * The default Docker stack publishes the app on the fixed port 3100. The
 * host-native mode (TEST_HOST_STACK=1) binds the app to a free port instead:
 * the runner records it in TEST_APP_PORT (playwright.config.ts picks it before
 * global setup; tests/global-setup.ts picks it when unset, before the test
 * workers start), and every consumer resolves it through this module. Preset
 * TEST_APP_PORT to pin a port.
 */
export const appPort = Number(process.env.TEST_APP_PORT) || 3100
export const baseUrl = `http://localhost:${appPort}`

/** Any currently free loopback port (host-native application and mock AI). */
export function findFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer()
    server.once('error', reject)
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      if (!address || typeof address !== 'object') {
        server.close(() => reject(new Error('No loopback port available.')))
        return
      }
      server.close(() => resolve(address.port))
    })
  })
}

/**
 * Picks a free port for the test application and records it in TEST_APP_PORT,
 * so later-loaded modules (global setup, test workers) resolve the same port.
 */
export async function reserveAppPort(): Promise<number> {
  const port = await findFreePort()
  process.env.TEST_APP_PORT = String(port)
  return port
}

/** `TEST_KEEP_STACK=1` leaves the test stack running after the run (debugging, CI logs). */
export const keepStack = process.env.TEST_KEEP_STACK === '1'

/**
 * `TEST_HOST_STACK=1` runs the stack host-native: Next.js and the mock AI run
 * on the host, Docker only provides a disposable PostgreSQL database on a
 * dedicated port. The default (unset/0) keeps the fully Docker-based stack.
 */
export const hostStack = process.env.TEST_HOST_STACK === '1'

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
