import type { User } from '@/payload-types'
import { getPayloadClient } from '@/server/payload'

/**
 * Application authentication boundary.
 *
 * All protected server operations resolve identity through these functions,
 * which use Payload's native authentication. Business logic (tRPC
 * procedures, route handlers, server components) must not inspect cookies,
 * JWTs or provider APIs directly - keep future authentication options open
 * behind this thin module.
 *
 * Authorization is always enforced server-side, additionally backed by
 * Payload collection and field access control.
 */

export type Role = 'user' | 'admin'

export interface AuthenticatedUser {
  id: string | number
  email: string
  role: Role
  name?: string
}

/** Thrown when no valid session is present. */
export class UnauthorizedError extends Error {
  constructor(message = 'Authentication required') {
    super(message)
    this.name = 'UnauthorizedError'
  }
}

/** Thrown when the session exists but lacks the required role. */
export class ForbiddenError extends Error {
  constructor(message = 'Administrator role required') {
    super(message)
    this.name = 'ForbiddenError'
  }
}

/** Maps a Payload user document onto the normalized application identity. */
function toAuthenticatedUser(user: User): AuthenticatedUser {
  return {
    id: user.id,
    email: user.email,
    role: user.role === 'admin' ? 'admin' : 'user',
    ...(user.name ? { name: user.name } : {}),
  }
}

/**
 * Resolves the authenticated identity from request headers via Payload's
 * native auth operation. Returns `null` for anonymous requests.
 */
export async function getCurrentUser(headers: Headers): Promise<AuthenticatedUser | null> {
  const payload = await getPayloadClient()
  const { user } = await payload.auth({ headers })
  return user ? toAuthenticatedUser(user as User) : null
}

/** Requires any authenticated user; throws `UnauthorizedError` otherwise. */
export async function requireUser(headers: Headers): Promise<AuthenticatedUser> {
  const user = await getCurrentUser(headers)
  if (!user) throw new UnauthorizedError()
  return user
}

/** Requires an administrator; throws `UnauthorizedError` / `ForbiddenError`. */
export async function requireAdmin(headers: Headers): Promise<AuthenticatedUser> {
  const user = await requireUser(headers)
  if (user.role !== 'admin') throw new ForbiddenError()
  return user
}

export { toAuthenticatedUser }
