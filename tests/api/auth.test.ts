/**
 * Authentication through Payload's REST endpoints (long-lived tests).
 *
 * The learner app logs in and out via `/api/users/login|logout|me`; these
 * tests pin down the cookie contract, same-origin enforcement, server-side
 * sessions and account lockout. Wrong passwords are only ever sent to
 * disposable users - never to the demo accounts, which would be locked.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import {
  cleanupDisposableUsers,
  createDisposableUser,
  type DisposableUser,
} from './support/disposable-user'
import { demoAccounts, payloadAuthDefaults } from './support/env'
import { session, type Session } from './support/session'

let admin: Session
let disposable: DisposableUser

beforeAll(async () => {
  admin = session()
  await admin.login(demoAccounts.admin.email, demoAccounts.admin.password)
  disposable = await createDisposableUser(admin, { name: 'Auth test user' })
})

afterAll(async () => {
  await cleanupDisposableUsers()
  await admin.logout().catch(() => undefined)
})

function loginRequest(current: Session, email: string, password: string): Promise<Response> {
  return current.request('/api/users/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
}

describe('POST /api/users/login', () => {
  it('sets an HttpOnly, SameSite=Lax payload-token cookie', async () => {
    const browser = session()
    const response = await loginRequest(browser, disposable.email, disposable.password)

    expect(response.status).toBe(200)
    const cookie = response.headers
      .getSetCookie()
      .find((value) => value.startsWith('payload-token='))
    expect(cookie, 'login must set the payload-token cookie').toBeTruthy()
    expect(cookie?.toLowerCase()).toContain('httponly')
    expect(cookie?.toLowerCase()).toContain('samesite=lax')
    expect(browser.cookieValue('payload-token')).toBeTruthy()
  })

  it('rejects a wrong password with 401', async () => {
    const response = await loginRequest(session(), disposable.email, 'definitely-not-the-password')

    expect(response.status).toBe(401)
  })

  it('rejects an unknown email with 401', async () => {
    const response = await loginRequest(
      session(),
      `test-nobody-${crypto.randomUUID()}@example.com`,
      'whatever-password-1!',
    )

    expect(response.status).toBe(401)
  })
})

describe('GET /api/users/me', () => {
  it('returns the signed-in user without credential material', async () => {
    const browser = session()
    await browser.login(disposable.email, disposable.password)

    const body = await browser.me()
    expect(body.user?.email).toBe(disposable.email)
    const serialized = JSON.stringify(body)
    expect(serialized).not.toContain('"hash"')
    expect(serialized).not.toContain('"salt"')
    expect(serialized).not.toContain('"password"')
  })

  it('treats the cookie as absent when the request carries no Origin', async () => {
    const browser = session()
    await browser.login(disposable.email, disposable.password)

    const body = await browser.me()
    expect(body.user).not.toBeNull()
    const withoutOrigin = await browser.request('/api/users/me', { origin: null })
    expect(withoutOrigin.status).toBe(200)
    expect(((await withoutOrigin.json()) as { user: unknown }).user).toBeNull()
  })

  it('treats the cookie as absent with a foreign Origin', async () => {
    const browser = session()
    await browser.login(disposable.email, disposable.password)

    const foreign = await browser.request('/api/users/me', { origin: 'https://evil.example' })
    expect(foreign.status).toBe(200)
    expect(((await foreign.json()) as { user: unknown }).user).toBeNull()
  })
})

describe('POST /api/users/logout', () => {
  it('clears the session; the old token no longer resolves to a user', async () => {
    const browser = session()
    await browser.login(disposable.email, disposable.password)
    const token = browser.cookieValue('payload-token')
    expect(token).toBeTruthy()

    await browser.logout()
    expect((await browser.me()).user).toBeNull()

    // Sessions are server-side: replaying the old JWT must not resurrect it.
    const replay = await session().request('/api/users/me', {
      headers: { cookie: `payload-token=${token}` },
    })
    expect(replay.status).toBe(200)
    expect(((await replay.json()) as { user: unknown }).user).toBeNull()
  })
})

describe('account lockout', () => {
  it(`locks the account after ${payloadAuthDefaults.maxLoginAttempts} failed logins, so the correct password fails too`, async () => {
    // Own disposable user: this test intentionally fails logins repeatedly.
    const victim = await createDisposableUser(admin, { name: 'Lockout test user' })

    for (let attempt = 0; attempt < payloadAuthDefaults.maxLoginAttempts; attempt += 1) {
      const failed = await loginRequest(session(), victim.email, 'definitely-not-the-password')
      expect(failed.status).toBe(401)
    }

    const locked = await loginRequest(session(), victim.email, victim.password)
    expect(locked.status).toBe(401)
    const body = (await locked.json()) as { errors?: Array<{ message?: string }> }
    expect(JSON.stringify(body)).toMatch(/locked/i)
  })
})
