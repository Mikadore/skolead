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

/** A static description of one provider/model pair. */
export interface AiCandidate {
  /** Stable identifier used in the persisted routing preferences. */
  id: string
  provider: AiProviderKind
  /** Provider-specific model identifier. */
  modelId: string
  displayName: string
  /** Whether connection settings (API key or base URL) exist. */
  credentialsConfigured: boolean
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
