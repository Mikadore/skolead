import { getPublicAiStatus } from '@/server/ai'
import { publicProcedure, createTRPCRouter } from '../init'

/**
 * Non-sensitive AI status for UI gating. Never exposes credentials, health
 * details or configuration. Administrator details and controls live in the
 * `aiAdmin` router.
 */
export const aiRouter = createTRPCRouter({
  status: publicProcedure.query(() => getPublicAiStatus()),
})
