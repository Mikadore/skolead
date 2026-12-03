import { initTRPC, TRPCError } from '@trpc/server'
import type { AuthenticatedUser } from '@/server/auth'
import type { TRPCContext } from './context'

/**
 * tRPC setup with the shared request context.
 *
 * - `publicProcedure` - no authentication required.
 * - `protectedProcedure` - requires any authenticated user.
 * - `adminProcedure` - requires the "admin" role.
 *
 * Authorization is enforced here (and again by Payload access control for
 * every Local API call made with `overrideAccess: false`).
 */

const t = initTRPC.context<TRPCContext>().create()

export const createCallerFactory = t.createCallerFactory
export const createTRPCRouter = t.router
export const publicProcedure = t.procedure

interface AuthenticatedContext extends TRPCContext {
  user: AuthenticatedUser
}

export const protectedProcedure = t.procedure.use(({ ctx, next }) => {
  if (!ctx.user) {
    throw new TRPCError({ code: 'UNAUTHORIZED', message: 'Authentication required' })
  }
  return next({ ctx: { ...ctx, user: ctx.user } })
})

export const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== 'admin') {
    throw new TRPCError({ code: 'FORBIDDEN', message: 'Administrator role required' })
  }
  return next({ ctx: ctx as AuthenticatedContext })
})

export type { AuthenticatedContext }
