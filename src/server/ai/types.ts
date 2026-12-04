import type { LanguageModel } from 'ai'

/**
 * Shared AI subsystem types: provider/model candidates and their runtime
 * health state. Health lives in process memory only (see state.ts).
 */

export type AiProviderKind = 'gemini' | 'groq' | 'openrouter' | 'openai-compatible'

/**
 * Health states shown in the admin overview:
 * - `unconfigured` - no credentials for this provider.
 * - `unchecked` - configured but never probed or used.
 * - `checking` - a probe is currently running.
 * - `operational` - the last inference request succeeded.
 * - `rate-limited` - the provider reported quota/rate limiting.
 * - `unavailable` - the last request failed for another reason.
 * - `disabled` - an administrator turned this candidate off.
 */
export type AiHealthState =
  | 'unconfigured'
  | 'unchecked'
  | 'checking'
  | 'operational'
  | 'rate-limited'
  | 'unavailable'
  | 'disabled'

/**
 * Declared model capabilities and limits, hand-maintained per candidate.
 *
 * - `contextWindow` is the model's maximum context in tokens.
 * - `maxRequestTokens` is the practical per-request cap: a prompt (system,
 *   history, tool results) plus output must stay under it. This is smaller
 *   than the window on free tiers that throttle tokens per minute, and every
 *   tool step resends the accumulated context, so the cap applies per step.
 * - `tools` declares whether the model can call tools; unverified candidates
 *   must pass the tool-call check in `pnpm ai:smoke`.
 */
export interface AiModelLimits {
  contextWindow: number
  maxRequestTokens: number
  tools: boolean
}

/** A static description of one provider/model pair. */
export interface AiCandidate extends AiModelLimits {
  /** Stable identifier used in the persisted routing preferences. */
  id: string
  provider: AiProviderKind
  /** Provider-specific model identifier. */
  modelId: string
  displayName: string
  /** Whether connection settings (API key or base URL) exist. */
  credentialsConfigured: boolean
}

/**
 * What a feature needs from the model. `getAiModel` skips candidates that do
 * not meet the requirements; `getModelLimits` sizes budgets so that fallback
 * never overflows the smallest candidate that can be tried.
 */
export interface AiModelRequirements {
  /** Only candidates that support tool calls. */
  tools?: boolean
  /** Only candidates whose per-request cap covers this many tokens. */
  minRequestTokens?: number
}

/** The candidate the router picked for one generation step (no secrets). */
export interface AiCandidateSelection {
  provider: AiProviderKind
  modelId: string
}

/** Runtime health state for one candidate, kept in process memory. */
export interface AiCandidateState {
  candidate: AiCandidate
  /** Administrator toggle; false removes the candidate from routing. */
  enabled: boolean
  health: AiHealthState
  /** ISO timestamp of the last health update. */
  lastCheckedAt: string | null
  /** Latency of the last successful inference in milliseconds. */
  latencyMs: number | null
  /** Sanitized reason of the last failure. */
  failureReason: string | null
  /** Epoch ms until which the candidate is skipped after a failure. */
  cooldownUntil: number
  /** Prevents overlapping probes of the same candidate. */
  probing: boolean
}

/** Model factory: one cached `LanguageModel` per candidate. */
export type AiModelFactory = (candidate: AiCandidate) => LanguageModel
