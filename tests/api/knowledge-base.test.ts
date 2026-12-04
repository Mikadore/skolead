import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { demoAccounts } from './support/env'
import { cleanupDisposableUsers, createDisposableUser } from './support/disposable-user'
import { session, type Session } from './support/session'

let admin: Session
let learner: Session
let rootAdmin: Session
let topicId: number | undefined
let articleId: number | undefined

async function postJson(current: Session, path: string, data: unknown): Promise<Response> {
  return current.request(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(data),
  })
}

beforeAll(async () => {
  rootAdmin = session()
  await rootAdmin.login(demoAccounts.admin.email, demoAccounts.admin.password)
  const disposableAdmin = await createDisposableUser(rootAdmin, {
    name: 'Knowledge base test admin',
    role: 'admin',
  })
  admin = disposableAdmin.session
  const disposableLearner = await createDisposableUser(rootAdmin, {
    name: 'Knowledge base test reader',
  })
  learner = disposableLearner.session
})

afterAll(async () => {
  if (articleId) await admin.request(`/api/articles/${articleId}`, { method: 'DELETE' })
  if (topicId) await admin.request(`/api/knowledge-topics/${topicId}`, { method: 'DELETE' })
  await cleanupDisposableUsers()
  await Promise.all([
    admin.logout().catch(() => undefined),
    learner.logout().catch(() => undefined),
    rootAdmin.logout().catch(() => undefined),
  ])
})

describe('knowledge base main path', () => {
  it('blocks anonymous access and lets an authenticated learner open an admin article', async () => {
    const anonymous = await session().request('/knowledge-base')
    expect(anonymous.status).toBe(307)

    const topicResponse = await postJson(admin, '/api/knowledge-topics?locale=en', {
      title: 'Test leadership topic',
      description: 'Topic description',
      order: 10,
    })
    expect(topicResponse.status).toBe(201)
    topicId = ((await topicResponse.json()) as { doc: { id: number } }).doc.id

    const articleResponse = await postJson(admin, '/api/articles?locale=en', {
      title: 'Test leadership article',
      topic: topicId,
      body: 'A short article for the access check.',
      order: 10,
    })
    expect(articleResponse.status).toBe(201)
    articleId = ((await articleResponse.json()) as { doc: { id: number } }).doc.id

    const page = await learner.request(`/knowledge-base/${articleId}`)
    expect(page.status).toBe(200)
    expect(await page.text()).toContain('Test leadership article')
  })

  it('serves the seeded content by slug, the tools overview and search metadata', async () => {
    const tools = await learner.request('/knowledge-base/tools')
    expect(tools.status).toBe(200)
    expect(await tools.text()).toContain('Microsoft Teams')

    const article = await learner.request('/knowledge-base/giving-feedback-sbi')
    expect(article.status).toBe(200)
    expect(await article.text()).toContain('/content/sbi-model.webp')

    const api = await learner.request(
      '/api/articles?locale=cs&where[slug][equals]=microsoft-outlook&depth=0',
    )
    const { docs } = (await api.json()) as {
      docs: { contentType: string; keywords: string[]; tool: { url: string } }[]
    }
    expect(docs[0]?.contentType).toBe('tool')
    expect(docs[0]?.keywords).toContain('zasedačka')
    expect(docs[0]?.tool.url).toMatch(/^https:\/\//)
  })
})
