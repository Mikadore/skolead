import { test as base, expect } from '@playwright/test'

/**
 * Test fixture that watches the browser console and uncaught page errors.
 *
 * Both are attached to the test result (visible in reports and traces);
 * uncaught page errors additionally fail the test, because a crashed page is
 * never acceptable even when the assertion itself passed.
 */
export const test = base.extend({
  page: async ({ page }, use) => {
    const consoleErrors: string[] = []
    const pageErrors: string[] = []

    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text())
    })
    page.on('pageerror', (error) => pageErrors.push(`${error.name}: ${error.message}`))

    await use(page)

    if (consoleErrors.length > 0) {
      test.info().attach('console-errors.txt', {
        body: consoleErrors.join('\n'),
        contentType: 'text/plain',
      })
    }
    if (pageErrors.length > 0) {
      const listing = pageErrors.join('\n')
      test.info().attach('page-errors.txt', { body: listing, contentType: 'text/plain' })
      throw new Error(`Uncaught page error(s):\n${listing}`)
    }
  },
})

export { expect }
