/**
 * The header's admin link is a UI affordance only: hidden for ordinary users,
 * shown for administrators. Test the header on the chat page; its label text is hidden on
 * small screens, so only the link itself is asserted.
 */
import { expect, test } from './fixture'

const headerAdminLink = 'header a[href="/admin"]'

test('hides the admin link from ordinary users', async ({ page }) => {
  await page.goto('/chat')
  await expect(page.locator(headerAdminLink)).toHaveCount(0)
})

test.describe('as an administrator', () => {
  test.use({ storageState: 'playwright/.auth/admin.json' })

  test('shows the admin link', async ({ page }) => {
    await page.goto('/chat')
    await expect(page.locator(headerAdminLink)).toBeVisible()
  })
})
