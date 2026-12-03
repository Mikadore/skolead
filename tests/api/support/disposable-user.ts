import { randomUUID } from 'node:crypto'

import { session, type Session } from './session'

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
}

/** Everything needed to delete the user again, registered right after creation. */
interface CleanupEntry {
  email: string
  id: string
  admin: Session
}

/** Every disposable user created by this process; cleaned up by the test files. */
const created: CleanupEntry[] = []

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
  const doc = ((await createdResponse.json()) as { doc: { id: string | number } }).doc
  const id = String(doc.id)

  // Register for cleanup before anything else can fail (e.g. the login below),
  // so a half-created user is still deleted.
  const entry: CleanupEntry = { email, id, admin }
  created.push(entry)

  const userSession = session()
  await userSession.login(email, password)

  return { email, password, name, id, role, session: userSession }
}

/**
 * Deletes everything this test file created. Call from `afterAll`.
 *
 * Every delete is attempted even if some fail; a 404 counts as already
 * cleaned up. Fails once, listing the users that could not be deleted.
 */
export async function cleanupDisposableUsers(): Promise<void> {
  const pending = created.splice(0)
  const results = await Promise.allSettled(
    pending.map(async (entry) => {
      const response = await entry.admin.request(`/api/users/${entry.id}`, { method: 'DELETE' })
      if (!response.ok && response.status !== 404) {
        throw new Error(`HTTP ${response.status}`)
      }
    }),
  )

  const failures = results
    .map((result, index) => ({ entry: pending[index], result }))
    .filter(
      (item): item is { entry: CleanupEntry; result: PromiseRejectedResult } =>
        item.result.status === 'rejected',
    )
  if (failures.length > 0) {
    const details = failures
      .map((failure) => `${failure.entry.email} (${String(failure.result.reason)})`)
      .join('; ')
    throw new Error(`Failed to delete disposable test user(s): ${details}`)
  }
}
