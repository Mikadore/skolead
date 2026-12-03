import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { cache } from 'react'

import { getCurrentUser, type AuthenticatedUser } from '.'

/** One session lookup per request, shared by a page and its layouts. */
const getPageUser = cache(async () => getCurrentUser(await headers()))

/**
 * Session check for protected pages and layouts: returns the signed-in user or
 * redirects to `/login`. Every protected page calls this itself.
 */
export async function requirePageUser(): Promise<AuthenticatedUser> {
  const user = await getPageUser()
  if (!user) redirect('/login')
  return user
}
