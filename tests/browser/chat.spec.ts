/**
 * AI chat streaming in the UI (scaffold surface).
 *
 * Skipped on stacks without AI: the /chat page itself shows the localized
 * "not configured" notice when AI is disabled, which is how the test detects
 * it. With the mock AI enabled, a sent message must produce the mock reply.
 */
import { expect, test } from './fixture'

import messages from '../../src/messages/en.json' with { type: 'json' }

test('streams the mock AI reply into the conversation', async ({ page }) => {
  await page.goto('/chat')

  if (await page.getByText(messages.chat.disabled).isVisible()) {
    test.skip(true, 'AI is not configured on this stack')
  }

  await page.getByPlaceholder(messages.chat.placeholder).fill('Hello')
  await page.getByRole('button', { name: 'Submit' }).click()

  await expect(page.getByText(/Hello from the mock AI server!/)).toBeVisible({ timeout: 30_000 })
})
