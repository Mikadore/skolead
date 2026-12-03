import { publicProcedure, createTRPCRouter } from '../init'

/**
 * Example public procedure. Extend with application routers per feature;
 * do not add generic CRUD generators.
 */
export const healthRouter = createTRPCRouter({
  ping: publicProcedure.query(() => ({
    ok: true,
    timestamp: new Date().toISOString(),
  })),
})
