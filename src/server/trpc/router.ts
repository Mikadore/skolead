import { adminRouter } from './routers/admin'
import { aiRouter } from './routers/ai'
import { aiAdminRouter } from './routers/ai-admin'
import { authRouter } from './routers/auth'
import { demoRouter } from './routers/demo'
import { healthRouter } from './routers/health'
import { createTRPCRouter } from './init'

/** Root application router. End-to-end types are inferred from here. */
export const appRouter = createTRPCRouter({
  health: healthRouter,
  auth: authRouter,
  demo: demoRouter,
  admin: adminRouter,
  ai: aiRouter,
  aiAdmin: aiAdminRouter,
})

export type AppRouter = typeof appRouter
