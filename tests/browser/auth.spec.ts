/**
 * Sign-in and sign-out through the UI, using the demo user account.
 *
 * Expected strings come from src/messages/en.json (the browser defaults to
 * English); locators are role-, label- and placeholder-based.
 *
 * The whole flow runs in one test from an anonymous start: signing out
 * revokes that browser session's server-side session, which must not be the
 * session the shared storage state (user.json) relies on - later specs in
 * the same project would otherwise run without a session.
 */
import { expect, test } from './fixture'

import { demoAccounts } from '../api/support/env'
import messages from '../../src/messages/en.json' with { type: 'json' }

test.use({ storageState: { cookies: [], origins: [] } })

test('sign in through the UI shows the identity; sign out resets it', async ({ page }) => {
  await page.goto('/login')

  await page.getByLabel(messages.login.email).fill(demoAccounts.user.email)
  await page.getByLabel(messages.login.password).fill(demoAccounts.user.password)
  await page.getByRole('button', { name: messages.login.submit }).click()

  // The login page redirects signed-in users home.
  await expect(page).toHaveURL(/\/$/)
  await expect(
    page.getByText(messages.home.identity.signedInAs.replace('{email}', demoAccounts.user.email)),
  ).toBeVisible()
  await expect(page.getByRole('button', { name: messages.nav.logout })).toBeVisible()

  await page.getByRole('button', { name: messages.nav.logout }).click()

  await expect(page.getByText(messages.home.identity.notSignedIn)).toBeVisible()
  await expect(page.getByRole('button', { name: messages.nav.logout })).toHaveCount(0)
})
