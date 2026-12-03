/** No horizontal overflow on the two always-reachable pages. */
import { expect, test } from './fixture'

test.use({ storageState: { cookies: [], origins: [] } })

for (const path of ['/', '/login']) {
  test(`no horizontal overflow on ${path}`, async ({ page }) => {
    await page.goto(path)

    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }))

    expect(overflow.scrollWidth, `page ${path} must not scroll horizontally`).toBeLessThanOrEqual(
      overflow.clientWidth,
    )
  })
}
