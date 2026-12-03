import { createTRPCRouter, adminProcedure } from '../init'

/**
 * Administrator-only example procedure.
 *
 * Administrative Local API calls intentionally bypass Payload access checks
 * (`overrideAccess: true`) and must therefore stay confined to trusted
 * server-side code behind `adminProcedure`.
 */
export const adminRouter = createTRPCRouter({
  stats: adminProcedure.query(async ({ ctx }) => {
    const userCount = await ctx.payload.count({ collection: 'users', overrideAccess: true })
    return {
      users: userCount.totalDocs,
      generatedAt: new Date().toISOString(),
    }
  }),
})
