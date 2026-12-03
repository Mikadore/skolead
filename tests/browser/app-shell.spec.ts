import { expect, test } from './fixture'

import messages from '../../src/messages/en.json' with { type: 'json' }

test('uses the drawer until the desktop sidebar breakpoint', async ({ page }) => {
  const menuButton = page.getByRole('button', { name: messages.sidebar.openMenu })
  const sidebarNavigation = page.getByRole('navigation', { name: messages.sidebar.navLabel })

  await page.setViewportSize({ width: 780, height: 1280 })
  await page.goto('/home')
  await page.screenshot({ path: test.info().outputPath('sidebar-at-780px.png') })

  await expect(menuButton).toBeVisible()
  await expect(sidebarNavigation).toBeHidden()

  await page.setViewportSize({ width: 1024, height: 1280 })

  await expect(menuButton).toBeHidden()
  await expect(sidebarNavigation).toBeVisible()
})
