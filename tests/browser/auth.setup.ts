import { mkdirSync } from 'node:fs'

import { expect, test as setup, type APIRequestContext } from '@playwright/test'

import { baseUrl, demoAccounts } from '../api/support/env'

/**
 * Signs the demo user and demo admin in through Payload's REST endpoint and
 * saves their session cookies as storage states. Run once per run by the
 * `setup` project; every browser project then starts from a real session.
 *
 * Storage states are regenerated on every run; they contain nothing beyond
 * the short-lived session cookie.
 */

const authDirectory = 'playwright/.auth'

async function signInAndSave(
  context: APIRequestContext,
  account: { email: string; password: string },
  file: string,
): Promise<void> {
  const response = await context.post('/api/users/login', {
    data: { email: account.email, password: account.password },
  })
  expect(
    response.ok(),
    `API login for ${account.email} failed (HTTP ${response.status}); is the stack seeded?`,
  ).toBeTruthy()
  await context.storageState({ path: file })
  await context.dispose()
}

setup('authenticate the demo accounts through the API', async ({ playwright }) => {
  mkdirSync(authDirectory, { recursive: true })

  const userContext = await playwright.request.newContext({
    baseURL: baseUrl,
    extraHTTPHeaders: { Origin: baseUrl },
  })
  await signInAndSave(userContext, demoAccounts.user, `${authDirectory}/user.json`)

  const adminContext = await playwright.request.newContext({
    baseURL: baseUrl,
    extraHTTPHeaders: { Origin: baseUrl },
  })
  await signInAndSave(adminContext, demoAccounts.admin, `${authDirectory}/admin.json`)
})
