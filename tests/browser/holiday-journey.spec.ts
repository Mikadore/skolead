import { randomUUID } from 'node:crypto'

import { expect, test } from './fixture'
import { demoAccounts } from '../api/support/env'

test('company holiday completion unlocks a follow-up that survives refresh', async ({
  page,
  playwright,
}) => {
  await page.goto('/home')
  const appUrl = new URL(page.url()).origin
  const admin = await playwright.request.newContext({
    baseURL: appUrl,
    extraHTTPHeaders: { Origin: appUrl },
  })
  const email = `holiday-${randomUUID()}@example.com`
  const password = `T-${randomUUID()}-aA1!`
  let userId: string | null = null

  try {
    const adminLogin = await admin.post('/api/users/login', {
      data: { email: demoAccounts.admin.email, password: demoAccounts.admin.password },
    })
    expect(adminLogin.ok()).toBeTruthy()
    const created = await admin.post('/api/users', {
      data: { email, password, name: 'Holiday journey browser test', role: 'user' },
    })
    expect(created.ok()).toBeTruthy()
    userId = String(((await created.json()) as { doc: { id: string | number } }).doc.id)
    const learnerLogin = await page.request.post(`${appUrl}/api/users/login`, {
      data: { email, password },
      headers: { Origin: appUrl },
    })
    expect(learnerLogin.ok()).toBeTruthy()

    await page.goto('/lessons/company-holiday')
    await expect(
      page.getByRole('heading', { name: 'Getting your team ready for the Company-wide holiday' }),
    ).toBeVisible()

    const posterResponse = page.waitForResponse((response) =>
      response.url().includes('company-holiday-vacation-basics.jpg'),
    )
    const videoResponse = page.waitForResponse((response) =>
      response.url().includes('company-holiday-vacation-basics.mp4'),
    )
    await page.getByRole('button', { name: 'Start', exact: true }).click()
    await expect(page.locator('video')).toBeVisible()
    const [poster, video] = await Promise.all([posterResponse, videoResponse])
    expect(poster.ok()).toBeTruthy()
    expect(video.ok()).toBeTruthy()
    await expect
      .poll(() =>
        page.locator('video').evaluate((element) => (element as HTMLVideoElement).readyState),
      )
      .toBeGreaterThan(0)
    await page.getByRole('button', { name: 'Skip video' }).click()

    await page.getByRole('button', { name: 'Continue', exact: true }).click()
    await page.getByRole('button', { name: '14 calendar days', exact: true }).click()
    await page.getByRole('button', { name: 'Check', exact: true }).click()
    await page.getByRole('button', { name: 'Continue', exact: true }).click()
    await page.getByRole('button', { name: 'Continue', exact: true }).click()

    const tasks = [
      ['Enter vacation plans in the HR system', 'By end of Q1 / start of Q2'],
      ['Name the on-call people', 'By end of Q1 / start of Q2'],
      ['Set Out-of-Office with your deputy', 'Final week before'],
      ['Hand over unfinished tasks', 'Final week before'],
      ['Welcome-back check-in with the team', 'First days back'],
      ['Review incidents from the holiday', 'First days back'],
    ] as const
    for (const [task, timing] of tasks) {
      await page.getByRole('button', { name: task, exact: true }).click()
      await page.getByRole('button', { name: timing, exact: true }).click()
    }
    await page.getByRole('button', { name: 'Check', exact: true }).click()
    await page.getByRole('button', { name: 'Continue', exact: true }).click()

    const recapAnswers = [
      'It is agreed in advance with the KOVO union',
      'True',
      'By end of Q1 / start of Q2',
      'False',
      'Out-of-Office with your deputy’s contacts',
    ]
    for (const answer of recapAnswers) {
      await page.getByRole('button', { name: answer, exact: true }).click()
      await page.getByRole('button', { name: 'Check', exact: true }).click()
      await page.getByRole('button', { name: 'Continue', exact: true }).click()
    }

    await expect(page.getByRole('heading', { name: 'Lesson passed!' })).toBeVisible()
    await page.getByRole('link', { name: 'Back to my path' }).click()
    await expect(page.getByText('Completed', { exact: true })).toBeVisible()
    await expect(
      page.getByRole('heading', { name: 'Confirm on-call people and handovers.' }),
    ).toBeVisible()

    await page.getByRole('button', { name: 'Accept action' }).click()
    await expect(page.getByRole('button', { name: 'Mark as done' })).toBeVisible()
    await page.reload()
    await page.getByRole('button', { name: 'Mark as done' }).click()
    await expect(page.getByText('Marked as done')).toBeVisible()
    await page.reload()
    await expect(page.getByText('Marked as done')).toBeVisible()
  } finally {
    if (userId) {
      const deleted = await admin.delete(`/api/users/${userId}`)
      expect(deleted.ok()).toBeTruthy()
    }
    await admin.dispose()
  }
})
