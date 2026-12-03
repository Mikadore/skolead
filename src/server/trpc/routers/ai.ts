import { tryGetAiConfig } from '@/server/config'
import { publicProcedure, createTRPCRouter } from '../init'

/**
 * Non-sensitive AI status for UI gating. Never exposes credentials or
 * full configuration.
 */
export const aiRouter = createTRPCRouter({
  status: publicProcedure.query(() => {
    const config = tryGetAiConfig()
    return {
      enabled: config !== null,
      model: config?.model ?? null,
      provider: config?.provider ?? null,
    }
  }),
})
