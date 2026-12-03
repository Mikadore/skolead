/**
 * Small client-safe auth helpers.
 *
 * The login and logout flows use Payload's native REST authentication
 * endpoints so session cookies are established correctly by the server.
 */

export const AUTH_COOKIE_NAME = 'payload-token'

export interface AuthRestError {
  errors?: Array<{ message?: string }>
}

export async function loginWithPayload(
  email: string,
  password: string,
): Promise<{ ok: true } | { ok: false; status: number }> {
  const response = await fetch('/api/users/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify({ email, password }),
  })

  if (response.ok) return { ok: true }
  return { ok: false, status: response.status }
}

/** Resolves once there is no session; throws if the user may still be signed in. */
export async function logoutWithPayload(): Promise<void> {
  const response = await fetch('/api/users/logout', {
    method: 'POST',
    credentials: 'same-origin',
  })
  if (response.ok) return

  // Payload answers 400 when there is no session left to end. Confirm that.
  if (response.status === 400) {
    const me = await fetch('/api/users/me', { credentials: 'same-origin' })
    if (me.ok && ((await me.json()) as { user: unknown }).user === null) return
  }
  throw new Error(`Logout failed: HTTP ${response.status}`)
}
