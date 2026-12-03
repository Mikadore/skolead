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

export async function logoutWithPayload(): Promise<void> {
  await fetch('/api/users/logout', {
    method: 'POST',
    credentials: 'same-origin',
  })
}
