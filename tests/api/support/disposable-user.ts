import { randomUUID } from 'node:crypto'

import { session, type PayloadUser, type Session } from './session'

/**
 * Throwaway users for tests that mutate anything or could lock an account.
 *
 * Rules:
 * - Never use the demo accounts for failing logins or mutations.
 * - Every disposable user is deleted again; each test file calls
 *   `cleanupDisposableUsers()` in its `afterAll`.
 */

export interface DisposableUser {
  email: string
  password: string
  name: string
  id: string
  role: 'user' | 'admin'
  /** A session already logged in as this user. */
  session: Session
  /** Deletes the user through the admin session (idempotent). */
  cleanup: () => Promise<void>
}

/** Every disposable user created by this process; cleaned up by the test files. */
const created: DisposableUser[] = []

export async function createDisposableUser(
  admin: Session,
  overrides: { name?: string; role?: 'user' | 'admin' } = {},
): Promise<DisposableUser> {
  const email = `test-${randomUUID()}@example.com`
  const password = `T-${randomUUID()}-aA1!`
  const name = overrides.name ?? 'API test user'
  const role = overrides.role ?? 'user'

  const createdResponse = await admin.request('/api/users', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password, name, role }),
  })
  if (!createdResponse.ok) {
    throw new Error(
      `Creating disposable user failed: HTTP ${createdResponse.status} ${await createdResponse.text()}`,
    )
  }
  const doc = ((await createdResponse.json()) as { doc: PayloadUser }).doc

  const userSession = session()
  await userSession.login(email, password)

  const user: DisposableUser = {
    email,
    password,
    name,
    id: String(doc.id),
    role,
    session: userSession,
    cleanup: async () => {
      const deleted = await admin.request(`/api/users/${doc.id}`, { method: 'DELETE' })
      if (!deleted.ok && deleted.status !== 404) {
        throw new Error(`Deleting disposable user ${email} failed: HTTP ${deleted.status}`)
      }
    },
  }
  created.push(user)
  return user
}

/** Deletes everything this test file created. Call from `afterAll`. */
export async function cleanupDisposableUsers(): Promise<void> {
  for (const user of created.splice(0)) {
    await user.cleanup()
  }
}
