/**
 * tRPC transport and identity contract (long-lived tests).
 *
 * These tests pin down how the browser talks to `/api/trpc`: single and
 * batched requests, the error envelope (`data.httpStatus`, `data.code`) and
 * identity resolution through `auth.me`. They must keep passing no matter
 * which feature routers exist.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import {
  cleanupDisposableUsers,
  createDisposableUser,
  type DisposableUser,
} from './support/disposable-user'
import { demoAccounts, expectProduction } from './support/env'
import { session, type Session } from './support/session'
import { trpc } from './support/trpc'

let adminSession: Session
let disposable: DisposableUser

beforeAll(async () => {
  adminSession = session()
  await adminSession.login(demoAccounts.admin.email, demoAccounts.admin.password)
  disposable = await createDisposableUser(adminSession, { name: 'tRPC test user' })
})

afterAll(async () => {
  await cleanupDisposableUsers()
  await adminSession.logout().catch(() => undefined)
})

describe('tRPC transport', () => {
  it('answers a raw batched request like the browser’s httpBatchLink', async () => {
    // httpBatchLink batches input-less queries as {"0":null,"1":null}.
    const batchInput = encodeURIComponent(JSON.stringify({ 0: null, 1: null }))
    const response = await session().request(
      `/api/trpc/health.ping,auth.me?batch=1&input=${batchInput}`,
    )

    expect(response.status).toBe(200)
    const body = (await response.json()) as Array<{ result?: { data?: unknown } }>
    expect(body).toHaveLength(2)
    expect((body[0]?.result?.data as { ok?: boolean } | undefined)?.ok).toBe(true)
    expect(body[1]?.result?.data).toBeNull() // anonymous auth.me
  })

  it('answers 404 with NOT_FOUND for an unknown procedure', async () => {
    const response = await session().request('/api/trpc/definitely.missing')

    expect(response.status).toBe(404)
    const body = (await response.json()) as {
      error?: { data?: { code?: string; httpStatus?: number } }
    }
    expect(body.error?.data?.code).toBe('NOT_FOUND')
    expect(body.error?.data?.httpStatus).toBe(404)
  })

  it.skipIf(expectProduction)('includes the stack in development error responses', async () => {
    const response = await session().request('/api/trpc/definitely.missing')
    const body = (await response.json()) as { error?: { data?: { stack?: string } } }
    expect(body.error?.data?.stack).toBeTruthy()
  })

  it.skipIf(!expectProduction)('omits stacks from production error responses', async () => {
    const response = await session().request('/api/trpc/definitely.missing')
    const serialized = JSON.stringify(await response.json())
    expect(serialized).not.toContain('stack')
  })
})

describe('tRPC auth.me', () => {
  it('returns null for anonymous callers', async () => {
    const client = trpc(session())
    expect(await client.auth.me.query()).toBeNull()
  })

  it('returns the normalized identity for a user', async () => {
    const client = trpc(disposable.session)
    const identity = await client.auth.me.query()

    expect(identity).not.toBeNull()
    expect(String(identity?.id)).toBe(disposable.id)
    expect(identity?.email).toBe(disposable.email)
    expect(identity?.role).toBe('user')
    expect(identity?.name).toBe(disposable.name)
    expect(Object.keys(identity ?? {}).sort()).toEqual(['email', 'id', 'name', 'role'])
  })

  it('returns the admin identity for the admin', async () => {
    const client = trpc(adminSession)
    const identity = await client.auth.me.query()

    expect(identity?.email).toBe(demoAccounts.admin.email)
    expect(identity?.role).toBe('admin')
    expect(Object.keys(identity ?? {}).sort()).toEqual(['email', 'id', 'name', 'role'])
  })
})
