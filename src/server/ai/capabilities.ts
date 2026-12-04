import { getCandidateStates } from './registry'
import type { AiCandidate, AiCandidateState, AiModelLimits, AiModelRequirements } from './types'

/**
 * Model capability resolution.
 *
 * Candidates declare their limits in the registry (hand-maintained, they
 * differ by account tier). Feature code asks `getModelLimits(requirements)`
 * for the smallest limits among the candidates that can be tried, so budgets
 * sized from them never overflow whichever candidate the router picks -
 * including after a fallback.
 */

/** True when the candidate satisfies the requirements (no requirements = all). */
export function candidateMeetsRequirements(
  candidate: AiCandidate,
  requirements?: AiModelRequirements,
): boolean {
  if (requirements?.tools && !candidate.tools) return false
  if (
    requirements?.minRequestTokens !== undefined &&
    candidate.maxRequestTokens < requirements.minRequestTokens
  ) {
    return false
  }
  return true
}

/**
 * Candidates that routing could try right now: configured, enabled and not
 * administratively disabled. Cooled-down candidates are included because the
 * router still tries them as a last resort.
 */
function tryableCandidates(): AiCandidateState[] {
  return getCandidateStates().filter(
    (state) => state.candidate.credentialsConfigured && state.enabled,
  )
}

/** Smallest limits among the candidates that can be tried for the request. */
export function getModelLimits(requirements?: AiModelRequirements): AiModelLimits {
  const all = tryableCandidates()
  if (all.length === 0) return { contextWindow: 0, maxRequestTokens: 0, tools: false }

  const meeting = all.filter((state) => candidateMeetsRequirements(state.candidate, requirements))
  const considered = meeting.length > 0 ? meeting : all

  const smallest = (pick: (candidate: AiCandidate) => number): number =>
    Math.min(...considered.map((state) => pick(state.candidate)))

  return {
    // Every considered candidate supports the requirements only when the
    // requirements were met; otherwise routing degrades (no tools).
    tools: meeting.length > 0 && meeting.every((state) => state.candidate.tools),
    contextWindow: smallest((candidate) => candidate.contextWindow),
    maxRequestTokens: smallest((candidate) => candidate.maxRequestTokens),
  }
}
