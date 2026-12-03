/**
 * Access control on the users collection (long-lived tests), exercised
 * through Payload's REST API and GraphQL: the same rules the application
 * relies on (src/collections/Users.ts).
 *
 * Semantics worth remembering:
 * - Anonymous requests are rejected with 403 (access returns `false`).
 * - A signed-in user's read access is a query constraint (`self`), so reading
 *   somebody else's document by ID looks like a missing document (404), while
 *   lists silently only contain the user's own document.
 * - Mutating another user is a plain 403.
 * - The `role` field can only be written by admins; other writers are silently
 *   ignored (HTTP 200, role unchanged) - assert the stored role, never the
 *   status code alone.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import {
  cleanupDisposableUsers,
  createDisposableUser,
  type DisposableUser,
} from './support/disposable-user'
import { demoAccounts } from './support/env'
import { session, type Session } from './support/session'

let admin: Session
let alice: DisposableUser
let bob: DisposableUser

beforeAll(async () => {
  admin = session()
  await admin.login(demoAccounts.admin.email, demoAccounts.admin.password)
  alice = await createDisposableUser(admin, { name: 'Access test user' })
  bob = await createDisposableUser(admin, { name: 'Access test user 2' })
})

afterAll(async () => {
  await cleanupDisposableUsers()
  await admin.logout().catch(() => undefined)
})

function jsonRequest(
  current: Session,
  path: string,
  method: string,
  data: unknown,
): Promise<Response> {
  return current.request(path, {
    method,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(data),
  })
}

async function graphql(
  current: Session,
  query: string,
): Promise<{ status: number; body: unknown }> {
  const response = await jsonRequest(current, '/api/graphql', 'POST', { query })
  return { status: response.status, body: await response.json() }
}

describe('anonymous access', () => {
  it('rejects POST /api/users with 403', async () => {
    const response = await jsonRequest(session(), '/api/users', 'POST', {
      email: `test-${crypto.randomUUID()}@example.com`,
      password: 'Not-Gonna-Happen-1!',
    })
    expect(response.status).toBe(403)
  })

  it('rejects POST /api/users/first-register with 403', async () => {
    const response = await jsonRequest(session(), '/api/users/first-register', 'POST', {
      email: `test-${crypto.randomUUID()}@example.com`,
      password: 'Not-Gonna-Happen-1!',
    })
    expect(response.status).toBe(403)
  })

  it('denies anonymous reads of the collection and single documents', async () => {
    const list = await session().request('/api/users')
    expect(list.status).toBe(403)
    const read = await session().request(`/api/users/${alice.id}`)
    expect(read.status).toBe(403)
  })
})

describe('an ordinary user', () => {
  it('lists only themselves', async () => {
    const response = await alice.session.request('/api/users?limit=100')
    expect(response.status).toBe(200)
    const body = (await response.json()) as { docs?: Array<{ email: string }> }
    const emails = body.docs?.map((doc) => doc.email) ?? []
    expect(emails.length).toBeGreaterThanOrEqual(1)
    for (const email of emails) expect(email).toBe(alice.email)
  })

  it('reads their own document', async () => {
    const response = await alice.session.request(`/api/users/${alice.id}`)
    expect(response.status).toBe(200)
    const doc = (await response.json()) as { email?: string; role?: string }
    expect(doc.email).toBe(alice.email)
  })

  it('cannot read another user (hidden, not forbidden)', async () => {
    const response = await alice.session.request(`/api/users/${bob.id}`)
    expect(response.status).toBe(404)
  })

  it('updates their own name', async () => {
    const response = await jsonRequest(alice.session, `/api/users/${alice.id}`, 'PATCH', {
      name: 'Renamed by test',
    })
    expect(response.status).toBe(200)
    const doc = ((await response.json()) as { doc?: { name?: string } }).doc
    expect(doc?.name).toBe('Renamed by test')
  })

  it('cannot update another user', async () => {
    const response = await jsonRequest(alice.session, `/api/users/${bob.id}`, 'PATCH', {
      name: 'Hacked name',
    })
    expect(response.status).toBe(403)
  })

  it('cannot delete another user', async () => {
    const response = await alice.session.request(`/api/users/${bob.id}`, { method: 'DELETE' })
    expect(response.status).toBe(403)
  })

  it('cannot delete themselves', async () => {
    const response = await alice.session.request(`/api/users/${alice.id}`, { method: 'DELETE' })
    expect(response.status).toBe(403)
  })

  it('cannot elevate themselves: the stored role stays "user"', async () => {
    // The request answers 200, but field-level access drops the role change.
    // Assert the stored role, not the status code.
    const response = await jsonRequest(alice.session, `/api/users/${alice.id}`, 'PATCH', {
      role: 'admin',
    })
    expect(response.status).toBe(200)
    const doc = ((await response.json()) as { doc?: { role?: string } }).doc
    expect(doc?.role).toBe('user')
    const freshIdentity = await alice.session.me()
    expect(freshIdentity.user?.role).toBe('user')
  })
})

describe('unlocking an account', () => {
  const unlock = (current: Session) =>
    jsonRequest(current, '/api/users/unlock', 'POST', { email: bob.email })

  it('is forbidden to anonymous callers and ordinary users', async () => {
    expect((await unlock(session())).status).toBe(403)
    expect((await unlock(alice.session)).status).toBe(403)
  })

  it('is allowed for an administrator', async () => {
    expect((await unlock(admin)).status).toBe(200)
  })
})

describe('an administrator', () => {
  it('creates a user with an explicit role', async () => {
    const elevated = await createDisposableUser(admin, { name: 'Admin-made admin', role: 'admin' })
    const identity = await elevated.session.me()
    expect(identity.user?.role).toBe('admin')
    expect(identity.user?.email).toBe(elevated.email)
  })

  it('reads all users', async () => {
    const response = await admin.request('/api/users?limit=100')
    expect(response.status).toBe(200)
    const body = (await response.json()) as { docs?: Array<{ email: string }> }
    const emails = body.docs?.map((doc) => doc.email) ?? []
    for (const expected of [demoAccounts.admin.email, alice.email, bob.email]) {
      expect(emails).toContain(expected)
    }
  })

  it('changes another user’s role', async () => {
    const response = await jsonRequest(admin, `/api/users/${bob.id}`, 'PATCH', { role: 'admin' })
    expect(response.status).toBe(200)
    const readBack = await admin.request(`/api/users/${bob.id}`)
    const stored = (await readBack.json()) as { role?: string }
    expect(stored.role).toBe('admin')
  })

  it('deletes a user, which then disappears', async () => {
    const victim = await createDisposableUser(admin, { name: 'Deletion test user' })
    const deleted = await admin.request(`/api/users/${victim.id}`, { method: 'DELETE' })
    expect(deleted.status).toBe(200)
    const readBack = await admin.request(`/api/users/${victim.id}`)
    expect(readBack.status).toBe(404)
  })
})

describe('GraphQL access control', () => {
  it('rejects anonymous Users queries as Forbidden', async () => {
    const { body } = await graphql(session(), '{ Users { totalDocs } }')
    const errors = (
      body as { errors?: Array<{ message?: string; extensions?: { name?: string } }> }
    ).errors
    expect(errors?.[0]?.message).toMatch(/not allowed/i)
    expect(errors?.[0]?.extensions?.name).toBe('Forbidden')
  })

  it('shows a user only themselves', async () => {
    const { status, body } = await graphql(alice.session, '{ Users { docs { email } } }')
    expect(status).toBe(200)
    const docs =
      (body as { data?: { Users?: { docs?: Array<{ email: string }> } } }).data?.Users?.docs ?? []
    expect(docs.length).toBeGreaterThanOrEqual(1)
    for (const doc of docs) expect(doc.email).toBe(alice.email)
  })

  it('ignores a role change through updateUser', async () => {
    const { body } = await graphql(
      alice.session,
      `mutation { updateUser(id: ${alice.id}, data: { role: admin }) { email role } }`,
    )
    const updated = (body as { data?: { updateUser?: { email?: string; role?: string } } }).data
      ?.updateUser
    expect(updated?.email).toBe(alice.email)
    expect(updated?.role).toBe('user')
    const freshIdentity = await alice.session.me()
    expect(freshIdentity.user?.role).toBe('user')
  })
})
