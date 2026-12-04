import { defineConfig, devices } from '@playwright/test'

import { baseUrl, hostStack, reserveAppPort } from './tests/api/support/env'

/**
 * Host-native mode binds the test application to a free port instead of 3100.
 * Playwright evaluates this config before global setup runs, so the port is
 * picked and recorded here (TEST_APP_PORT); global setup and the test workers
 * then resolve the same port through tests/api/support/env.ts.
 */
const appUrl = hostStack ? `http://localhost:${await reserveAppPort()}` : baseUrl
/**
 * Browser tests for developers, run locally - never in CI (no browser
 * installs there). tests/global-setup.ts starts a fresh ephemeral stack with
 * an in-memory database for every run and removes it afterwards.
 *
 * The `setup` project signs the demo user and demo admin in through the API
 * (with the Origin header Payload requires) and saves the session cookies;
 * every other project starts from the signed-in demo user. Outputs are tuned
 * for coding agents: failure screenshots, retained traces and an HTML report
 * that never opens a browser by itself.
 */
export default defineConfig({
  testDir: 'tests/browser',
  globalSetup: './tests/global-setup.ts',
  testMatch: '**/*.spec.ts',
  timeout: 60_000,
  expect: { timeout: 15_000 },
  // The suite shares one test stack; keep it deterministic.
  fullyParallel: false,
  workers: 1,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: appUrl,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'setup',
      testMatch: '**/*.setup.ts',
    },
    {
      name: 'desktop-chromium',
      use: { ...devices['Desktop Chrome'], storageState: 'playwright/.auth/user.json' },
      dependencies: ['setup'],
    },
    {
      name: 'mobile-chromium',
      use: { ...devices['Pixel 7'], storageState: 'playwright/.auth/user.json' },
      dependencies: ['setup'],
    },
    {
      name: 'mobile-webkit',
      use: { ...devices['iPhone 15'], storageState: 'playwright/.auth/user.json' },
      dependencies: ['setup'],
    },
  ],
})
