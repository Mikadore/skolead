import type { Payload } from 'payload'

import type { AuthenticatedUser } from '@/server/auth'
import { getCurrentUser } from '@/server/auth'
import { getPayloadClient } from '@/server/payload'

/**
 * Request-scoped tRPC context.
 *
 * Provides the configured Payload instance and the authenticated identity
 * resolved through the application auth boundary.
 */
export interface TRPCContext {
  payload: Payload
  user: AuthenticatedUser | null
}

export async function createTRPCContext(request: { req: Request }): Promise<TRPCContext> {
  const payload = await getPayloadClient()
  const user = await getCurrentUser(request.req.headers)
  return { payload, user }
}
