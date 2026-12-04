/**
 * The (app) sidebar and mobile drawer. Tests that sign out use a disposable
 * user, never the demo accounts or the shared storage state.
 */
import type { Page } from '@playwright/test'

import { expect, test } from './fixture'

import {
  cleanupDisposableUsers,
  createDisposableUser,
  type DisposableUser,
} from '../api/support/disposable-user'
import { baseUrl, demoAccounts } from '../api/support/env'
import { session } from '../api/support/session'
import cs from '../../src/messages/cs.json' with { type: 'json' }
import en from '../../src/messages/en.json' with { type: 'json' }

const mobile = { width: 390, height: 800 }
const desktop = { width: 1280, height: 900 }

const menuButton = (page: Page) => page.getByRole('button', { name: en.sidebar.openMenu })
const signOutButton = (page: Page) => page.getByRole('button', { name: en.nav.logout })

test.describe('signing out', () => {
  test.use({ storageState: { cookies: [], origins: [] } })

  const admin = session()
  let user: DisposableUser

  test.beforeAll(async () => {
    await admin.login(demoAccounts.admin.email, demoAccounts.admin.password)
  })

  test.beforeEach(async ({ page }) => {
    user = await createDisposableUser(admin, { name: 'Sidebar test user' })
    const response = await page.request.post('/api/users/login', {
      data: { email: user.email, password: user.password },
      headers: { Origin: baseUrl },
    })
    expect(response.ok()).toBeTruthy()
  })

  test.afterAll(async () => {
    await cleanupDisposableUsers()
    await admin.logout()
  })

  for (const [name, viewport] of Object.entries({ sidebar: desktop, drawer: mobile })) {
    test(`from the ${name} ends the session`, async ({ page }) => {
      await page.setViewportSize(viewport)
      await page.goto('/home')
      if (viewport === mobile) await menuButton(page).click()
      await page.screenshot({ path: test.info().outputPath(`${name}.png`), animations: 'disabled' })

      await signOutButton(page).click()
      await expect(page).toHaveURL(/\/login$/)

      await page.goBack()
      await expect(page.getByRole('heading', { name: en.appHome.title })).toHaveCount(0)
      await page.goto('/home')
      await expect(page).toHaveURL(/\/login$/)
    })
  }

  test('a failed request shows an error and stays signed in', async ({ page }) => {
    await page.setViewportSize(desktop)
    await page.route('**/api/users/logout', (route) => route.fulfill({ status: 500 }))
    await page.goto('/home')

    await signOutButton(page).click()

    await expect(page.getByText(en.common.error)).toBeVisible()
    await expect(signOutButton(page)).toBeEnabled()
    await expect(page).toHaveURL(/\/home$/)
  })

  test('an already ended session still leads to /login', async ({ page }) => {
    await page.setViewportSize(desktop)
    await page.goto('/home')
    await page.context().clearCookies()

    await signOutButton(page).click()

    await expect(page).toHaveURL(/\/login$/)
  })
})

test('hides Lesson studio from ordinary users', async ({ page }) => {
  await page.setViewportSize(desktop)
  await page.goto('/home')
  await expect(page.getByRole('link', { name: en.sidebar.nav.home })).toBeVisible()
  await expect(page.getByRole('link', { name: en.sidebar.nav.lessonStudio })).toHaveCount(0)
})

test.describe('as an administrator', () => {
  test.use({ storageState: 'playwright/.auth/admin.json' })

  test('shows Lesson studio', async ({ page }) => {
    await page.setViewportSize(desktop)
    await page.goto('/home')
    await expect(page.getByRole('link', { name: en.sidebar.nav.lessonStudio })).toBeVisible()
  })
})

test('the drawer closes by link, close button and widening', async ({ page }) => {
  await page.setViewportSize(mobile)
  await page.goto('/home')
  const drawer = page.getByRole('dialog')

  await menuButton(page).click()
  await drawer.getByRole('link', { name: en.sidebar.nav.home }).click()
  await expect(drawer).toHaveCount(0)

  await menuButton(page).click()
  await drawer.getByRole('button', { name: en.sidebar.closeMenu }).click()
  await expect(drawer).toHaveCount(0)

  await menuButton(page).click()
  await expect(drawer).toBeVisible()
  await page.setViewportSize(desktop)
  await expect(drawer).toHaveCount(0)
})

test('the top bar hides on scroll down and returns on scroll up or focus', async ({ page }) => {
  await page.setViewportSize(mobile)
  await page.goto('/home')
  const bar = page.locator('header')
  const scrollTo = (y: number) => page.evaluate((top) => window.scrollTo(0, top), y)
  // /home is shorter than the distances scrolled here.
  await page.addStyleTag({ content: 'main { min-height: 300vh }' })

  // Retried: the scroll listener is attached only after hydration.
  await expect(async () => {
    await scrollTo(0)
    await scrollTo(800)
    await expect(bar).not.toBeInViewport({ timeout: 1_000 })
  }).toPass()
  await scrollTo(600)
  await expect(bar).toBeInViewport()

  await scrollTo(900)
  await expect(bar).not.toBeInViewport()
  await menuButton(page).focus()
  await expect(bar).toBeInViewport()
})

test('switching to Czech from the sidebar persists', async ({ page }) => {
  await page.setViewportSize(desktop)
  await page.goto('/home')
  await page.getByRole('button', { name: en.language.label }).click()
  await page.getByRole('menuitem', { name: en.language.cs }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'cs')
  await page.reload()

  await expect(page.getByRole('button', { name: cs.nav.logout })).toBeVisible()
  await page.setViewportSize(mobile)
  await page.getByRole('button', { name: cs.sidebar.openMenu }).click()
  await expect(page.getByRole('button', { name: cs.sidebar.closeMenu })).toBeVisible()
  await page.screenshot({ path: test.info().outputPath('drawer-cs.png'), animations: 'disabled' })
})

for (const locale of ['en', 'cs']) {
  test(`no horizontal overflow on /home (${locale})`, async ({ page, context }) => {
    await context.addCookies([{ name: 'NEXT_LOCALE', value: locale, url: baseUrl }])
    await page.goto('/home')
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow).toBeLessThanOrEqual(0)
  })
}
