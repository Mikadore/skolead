/**
 * Page-level routing, locale cookie and PWA assets (long-lived tests).
 *
 * Plain HTTP assertions only - status codes, redirects and attributes, no
 * page copy. The browser-level behavior is covered by the Playwright tests.
 *
 * Sessions: the admin session exists to create the disposable user and for
 * the admin-only check; it is logged out again in `afterAll`. The signed-in
 * redirect tests use a disposable user so the demo accounts are never
 * written to.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import {
  cleanupDisposableUsers,
  createDisposableUser,
  type DisposableUser,
} from './support/disposable-user'
import { demoAccounts } from './support/env'
import { session, type Session } from './support/session'

let adminSession: Session
let redirectsUser: DisposableUser

beforeAll(async () => {
  adminSession = session()
  await adminSession.login(demoAccounts.admin.email, demoAccounts.admin.password)
  redirectsUser = await createDisposableUser(adminSession, { name: 'Pages test user' })
})

afterAll(async () => {
  await cleanupDisposableUsers()
  await adminSession.logout().catch(() => undefined)
})

describe('redirects', () => {
  it('redirects / to /home for anonymous and signed-in visitors', async () => {
    for (const visitor of [session(), redirectsUser.session]) {
      const response = await visitor.request('/')

      expect(response.status).toBe(307)
      expect(response.headers.get('location')).toBe('/home')
    }
  })

  it('redirects anonymous /chat to /login', async () => {
    const response = await session().request('/chat')

    expect(response.status).toBe(307)
    expect(response.headers.get('location')).toBe('/login')
  })

  it('redirects anonymous /home to /login', async () => {
    const response = await session().request('/home')

    expect(response.status).toBe(307)
    expect(response.headers.get('location')).toBe('/login')
  })

  it('serves /home to a signed-in user until they sign out', async () => {
    const user = await createDisposableUser(adminSession, { name: 'Home test user' })
    expect((await user.session.request('/home')).status).toBe(200)
    const oldCookie = `payload-token=${user.session.cookieValue('payload-token')}`

    await user.session.logout()

    const response = await session().request('/home', { headers: { cookie: oldCookie } })
    expect(response.status).toBe(307)
    expect(response.headers.get('location')).toBe('/login')
  })

  it('redirects signed-in /login back to /', async () => {
    const response = await redirectsUser.session.request('/login')

    expect(response.status).toBe(307)
    expect(response.headers.get('location')).toBe('/')
  })

  it('redirects /admin for an ordinary user to /admin/unauthorized', async () => {
    const response = await redirectsUser.session.request('/admin')

    expect(response.status).toBe(307)
    expect(response.headers.get('location')).toBe('/admin/unauthorized')
  })

  it('serves /admin to an administrator', { timeout: 180_000 }, async () => {
    // Long timeout: a cold development server compiles the Payload admin UI here.
    const response = await adminSession.request('/admin')

    expect(response.status).toBe(200)
  })
})

describe('locale cookie', () => {
  it('renders <html lang="cs"> for NEXT_LOCALE=cs', async () => {
    const response = await session().request('/login', {
      headers: { cookie: 'NEXT_LOCALE=cs' },
    })

    expect(response.status).toBe(200)
    const html = await response.text()
    expect(html).toContain('lang="cs"')
  })

  it('falls back to English for an invalid locale cookie', async () => {
    const response = await session().request('/login', {
      headers: { cookie: 'NEXT_LOCALE=xx' },
    })

    expect(response.status).toBe(200)
    const html = await response.text()
    expect(html).toContain('lang="en"')
    expect(html).not.toContain('lang="xx"')
  })
})

describe('PWA assets', () => {
  interface WebManifest {
    name?: string
    start_url?: string
    icons?: Array<{ src?: string; sizes?: string }>
  }

  it('serves the manifest with name, start_url and 192/512 icons', async () => {
    const response = await session().request('/manifest.webmanifest')

    expect(response.status).toBe(200)
    const manifest = (await response.json()) as WebManifest
    expect(typeof manifest.name).toBe('string')
    expect(manifest.name?.length ?? 0).toBeGreaterThan(0)
    expect(manifest.start_url).toBe('/')
    const sizes = manifest.icons?.map((icon) => icon.sizes) ?? []
    expect(sizes).toContain('192x192')
    expect(sizes).toContain('512x512')
  })

  it('serves every manifest icon', async () => {
    const response = await session().request('/manifest.webmanifest')
    const manifest = (await response.json()) as WebManifest
    const sources = (manifest.icons ?? [])
      .map((icon) => icon.src)
      .filter((source): source is string => typeof source === 'string')
    expect(sources.length).toBeGreaterThanOrEqual(2)

    for (const source of sources) {
      const icon = await session().request(source)
      expect(icon.status, `icon ${source}`).toBe(200)
    }
  })

  it('serves the service worker as JavaScript', async () => {
    const response = await session().request('/sw.js')

    expect(response.status).toBe(200)
    expect(response.headers.get('content-type') ?? '').toContain('javascript')
  })
})
