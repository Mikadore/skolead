import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { cleanupDisposableUsers, createDisposableUser } from './support/disposable-user'
import { demoAccounts } from './support/env'
import { session, type Session } from './support/session'

let rootAdmin: Session
let learner: Session

beforeAll(async () => {
  rootAdmin = session()
  await rootAdmin.login(demoAccounts.admin.email, demoAccounts.admin.password)
  learner = (await createDisposableUser(rootAdmin, { name: 'Lesson test learner' })).session
})

afterAll(async () => {
  await cleanupDisposableUsers()
  await rootAdmin.logout().catch(() => undefined)
})

describe('lessons', () => {
  it('requires sign-in for the page and the data', async () => {
    expect((await session().request('/lessons/approvals-101')).status).toBe(307)
    expect((await session().request('/api/lessons')).status).toBe(403)
  })

  it('serves the seeded lessons to a learner', async () => {
    for (const slug of ['approvals-101', 'company-holiday']) {
      expect((await learner.request(`/lessons/${slug}`)).status).toBe(200)
    }
  })

  it('falls back to the English video in Czech', async () => {
    const response = await learner.request(
      '/api/lessons?locale=cs&where[slug][equals]=company-holiday',
    )
    const { docs } = (await response.json()) as {
      docs: { steps: { blockType: string; video?: unknown }[] }[]
    }
    expect(docs[0]?.steps.find((step) => step.blockType === 'video')?.video).toBeTruthy()
  })

  it('does not let a learner create lessons', async () => {
    const response = await learner.request('/api/lessons', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ title: 'Nope' }),
    })
    expect(response.status).toBe(403)
  })
})
