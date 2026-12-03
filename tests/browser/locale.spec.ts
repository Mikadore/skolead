/**
 * The language switcher persists the choice in a cookie; Czech must survive a
 * reload. Expected strings come from src/messages/en.json and cs.json.
 */
import { expect } from './fixture'
import { test } from './fixture'

import en from '../../src/messages/en.json' with { type: 'json' }
import cs from '../../src/messages/cs.json' with { type: 'json' }

test.use({ storageState: { cookies: [], origins: [] } })

test('switching to Czech persists after a reload', async ({ page }) => {
  await page.goto('/')

  await page.getByRole('button', { name: en.language.label }).click()
  await page.getByRole('menuitem', { name: en.language.cs }).click()

  // The header re-renders with Czech strings and the html lang attribute flips.
  await expect(page.locator('html')).toHaveAttribute('lang', 'cs')
  await expect(page.getByRole('link', { name: cs.nav.home })).toBeVisible()

  await page.reload()

  await expect(page.locator('html')).toHaveAttribute('lang', 'cs')
  await expect(page.getByRole('link', { name: cs.nav.home })).toBeVisible()
})
