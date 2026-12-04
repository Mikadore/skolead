import { z } from 'zod'

import {
  getAiOverview,
  recheckAllCandidates,
  recheckCandidate,
  updateRoutingPrefs,
  getRoutingPrefs,
} from '@/server/ai'
import { createTRPCRouter, adminProcedure } from '../init'

/**
 * Administrator-only AI management: health overview, probes and routing
 * preferences. All procedures require the administrator role.
 */

const candidateIdSchema = z.string().min(1).max(100)

export const aiAdminRouter = createTRPCRouter({
  /** Full overview: availability, health and effective attempt order. */
  overview: adminProcedure.query(async () => getAiOverview()),

  /** Rechecks every configured candidate with a real inference request. */
  recheckAll: adminProcedure.mutation(async () => {
    await recheckAllCandidates()
    return getAiOverview()
  }),

  /** Rechecks one candidate. */
  recheck: adminProcedure.input(z.object({ id: candidateIdSchema })).mutation(async ({ input }) => {
    const found = await recheckCandidate(input.id)
    if (!found) throw new Error(`Unknown AI candidate: ${input.id}`)
    return getAiOverview()
  }),

  /** Enables or disables one candidate and persists the preference. */
  setEnabled: adminProcedure
    .input(z.object({ id: candidateIdSchema, enabled: z.boolean() }))
    .mutation(async ({ input }) => {
      const prefs = await getRoutingPrefs()
      const entry = prefs.candidates.find((candidate) => candidate.id === input.id)
      if (!entry) throw new Error(`Unknown AI candidate: ${input.id}`)
      entry.enabled = input.enabled
      await updateRoutingPrefs(prefs)
      return getAiOverview()
    }),

  /** Moves one candidate up or down in the attempt order. */
  move: adminProcedure
    .input(z.object({ id: candidateIdSchema, direction: z.enum(['up', 'down']) }))
    .mutation(async ({ input }) => {
      const prefs = await getRoutingPrefs()
      const index = prefs.candidates.findIndex((candidate) => candidate.id === input.id)
      if (index === -1) throw new Error(`Unknown AI candidate: ${input.id}`)
      const target = input.direction === 'up' ? index - 1 : index + 1
      if (target < 0 || target >= prefs.candidates.length) {
        return getAiOverview()
      }
      const [moved] = prefs.candidates.splice(index, 1)
      prefs.candidates.splice(target, 0, moved!)
      await updateRoutingPrefs(prefs)
      return getAiOverview()
    }),
})
