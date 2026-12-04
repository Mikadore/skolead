import type { ContextBudget } from './types'

/**
 * Token budgeting for the context layer.
 *
 * Tokens are estimated at roughly 3 characters per token, which is safe for
 * Czech text (no tokens are wasted on the estimate, so limits hold for both
 * catalog languages).
 */

/** Conservative characters-per-token ratio for English and Czech text. */
export const CHARS_PER_TOKEN = 3

/** Estimated token count of a text. */
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / CHARS_PER_TOKEN)
}

/** Characters that fit into the given token budget. */
export function budgetChars(tokens: number): number {
  return Math.max(0, tokens) * CHARS_PER_TOKEN
}

/** The smallest per-request limits the router can guarantee. */
export interface ResolvedLimits {
  contextWindow: number
  maxRequestTokens: number
  tools: boolean
}

/** Budget sizes derived from the profile and the resolved model limits. */
export interface ResolvedBudget {
  /** Whole per-request cap, including output and tool results. */
  requestTokens: number
  /** Cap for the always-sent context: instructions plus retrieved text. */
  staticTokens: number
  /** Cap for the chat history inside `staticTokens`. */
  historyTokens: number
  /** Cap for the retrieved reference material inside `staticTokens`. */
  retrievalTokens: number
  /** Cap for all tool results accumulated in one request. */
  toolResultTokens: number
  /** `maxOutputTokens` for the model call. */
  outputTokens: number
  /** Tool loop length. */
  maxSteps: number
}

/**
 * Fits the profile's upper-bound budget into the model limits.
 *
 * The per-request cap counts every tool step's resent context, so the shared
 * tool-result budget is reserved up front and the always-sent context
 * (instructions plus retrieval) plus history plus output must all fit in one
 * request. History gets at most 40% of the static budget so retrieval keeps
 * room even with long chats.
 */
export function planBudget(
  profile: ContextBudget,
  limits: ResolvedLimits,
  withTools: boolean,
): ResolvedBudget {
  const requestTokens = Math.max(
    1,
    Math.min(profile.contextTokens, limits.maxRequestTokens || profile.contextTokens),
  )
  const outputTokens = Math.max(1, Math.min(profile.outputTokens, Math.floor(requestTokens / 4)))
  const toolResultTokens = withTools
    ? Math.max(0, Math.min(profile.toolResultTokens, requestTokens - outputTokens))
    : 0
  const staticTokens = Math.max(0, requestTokens - outputTokens - toolResultTokens)
  const historyTokens = Math.max(0, Math.min(profile.historyTokens, Math.floor(staticTokens * 0.4)))

  return {
    requestTokens,
    staticTokens,
    historyTokens,
    retrievalTokens: Math.max(0, staticTokens - historyTokens),
    toolResultTokens,
    outputTokens,
    maxSteps: Math.max(1, Math.floor(profile.maxSteps)),
  }
}
