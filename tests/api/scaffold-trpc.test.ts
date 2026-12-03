/**
 * SCAFFOLD PROCEDURES - these will be replaced by real feature routers.
 *
 * `demo.secured`, `demo.locale`, `admin.stats` and `ai.status` only exist to
 * demonstrate the procedure kinds. Update this file whenever the procedures
 * change; do not build long-lived expectations on them here.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { locales } from '@/i18n/config'

import {
  cleanupDisposableUsers,
  createDisposableUser,
  type DisposableUser,
} from './support/disposable-user'
import { demoAccounts } from './support/env'
import { session, type Session } from './support/session'
import { trpc, trpcError } from './support/trpc'

let adminSession: Session
let disposable: DisposableUser

beforeAll(async () => {
  adminSession = session()
  await adminSession.login(demoAccounts.admin.email, demoAccounts.admin.password)
  disposable = await createDisposableUser(adminSession, { name: 'Scaffold test user' })
})

afterAll(async () => {
  await cleanupDisposableUsers()
  await adminSession.logout().catch(() => undefined)
})

describe('demo.secured (scaffold)', () => {
  it('rejects anonymous callers with 401', async () => {
    const error = await trpcError(trpc(session()).demo.secured.query())

    expect(error.data?.httpStatus).toBe(401)
    expect(error.data?.code).toBe('UNAUTHORIZED')
  })

  it('greets a signed-in user', async () => {
    const result = await trpc(disposable.session).demo.secured.query()

    expect(result.role).toBe('user')
    expect(result.message).toContain(disposable.name)
  })
})

describe('admin.stats (scaffold)', () => {
  it('rejects anonymous callers with 401', async () => {
    const error = await trpcError(trpc(session()).admin.stats.query())

    expect(error.data?.httpStatus).toBe(401)
    expect(error.data?.code).toBe('UNAUTHORIZED')
  })

  it('rejects ordinary users with 403', async () => {
    const error = await trpcError(trpc(disposable.session).admin.stats.query())

    expect(error.data?.httpStatus).toBe(403)
    expect(error.data?.code).toBe('FORBIDDEN')
  })

  it('returns the user count for an admin', async () => {
    const result = await trpc(adminSession).admin.stats.query()

    expect(result.users).toBeGreaterThan(0)
    expect(typeof result.generatedAt).toBe('string')
  })
})

describe('demo.locale (scaffold)', () => {
  it.each([...locales])('formats dates for %s', async (locale) => {
    const result = await trpc(disposable.session).demo.locale.query({ locale })

    expect(result.locale).toBe(locale)
    expect(typeof result.formattedDate).toBe('string')
    expect(result.formattedDate.length).toBeGreaterThan(0)
  })

  it('formats English and Czech differently', async () => {
    const client = trpc(disposable.session)
    const [en, cs] = await Promise.all([
      client.demo.locale.query({ locale: 'en' }),
      client.demo.locale.query({ locale: 'cs' }),
    ])

    expect(en.formattedDate).not.toBe(cs.formattedDate)
  })

  it('rejects an invalid locale with 400 BAD_REQUEST', async () => {
    const error = await trpcError(
      trpc(disposable.session).demo.locale.query({ locale: 'fr' as never }),
    )

    expect(error.data?.httpStatus).toBe(400)
    expect(error.data?.code).toBe('BAD_REQUEST')
  })

  it('rejects a missing locale with 400 BAD_REQUEST', async () => {
    // Raw request: the typed client cannot even omit the required input.
    const response = await disposable.session.request('/api/trpc/demo.locale')

    expect(response.status).toBe(400)
    const body = (await response.json()) as { error?: { data?: { code?: string } } }
    expect(body.error?.data?.code).toBe('BAD_REQUEST')
  })
})

describe('ai.status (scaffold)', () => {
  it('exposes exactly enabled, model and provider', async () => {
    const status = await trpc(session()).ai.status.query()

    expect(Object.keys(status).sort()).toEqual(['enabled', 'model', 'provider'])
  })

  it('is consistent about what it exposes', async () => {
    const status = await trpc(session()).ai.status.query()

    if (status.enabled) {
      expect(status.model).toBeTruthy()
      expect(status.provider).toBeTruthy()
    } else {
      expect(status.model).toBeNull()
      expect(status.provider).toBeNull()
    }
  })
})
