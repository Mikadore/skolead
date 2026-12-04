import { getAiConfig, type AiConfig } from '@/server/config'

import type { AiCandidate, AiCandidateState, AiHealthState } from './types'

/**
 * Candidate registry and in-memory health state.
 *
 * Candidates are derived from the validated configuration. Health state lives
 * in process memory (cached on `globalThis` so Next.js development reloads
 * keep it) and is never persisted; only the attempt order and enabled flags
 * are persisted through the Payload `ai-routing` global.
 */

/** Cooldown after a generic failure. */
const FAILURE_COOLDOWN_MS = 60_000
/** Cooldown after a rate-limit (429) response. */
const RATE_LIMIT_COOLDOWN_MS = 120_000

/** Default candidates, in the default attempt order. */
function buildCandidates(config: AiConfig): AiCandidate[] {
  const candidates: AiCandidate[] = []

  if (config.gemini.apiKey) {
    // One candidate per model; the primary is tuned for cheap bilingual work.
    const primaryModel = config.gemini.model ?? 'gemini-3.5-flash-lite'
    candidates.push({
      id: 'gemini-flash-lite',
      provider: 'gemini',
      modelId: primaryModel,
      displayName: 'Gemini Flash-Lite',
      credentialsConfigured: true,
    })
    if (!config.gemini.model) {
      // Secondary Gemini candidate only exists with the default selection,
      // so an explicit GEMINI_MODEL override does not create a duplicate.
      candidates.push({
        id: 'gemini-flash',
        provider: 'gemini',
        modelId: 'gemini-flash-latest',
        displayName: 'Gemini Flash (latest)',
        credentialsConfigured: true,
      })
    }
  }

  if (config.groq.apiKey) {
    candidates.push({
      id: 'groq-gpt-oss-120b',
      provider: 'groq',
      modelId: config.groq.model ?? 'openai/gpt-oss-120b',
      displayName: 'Groq GPT-OSS 120B',
      credentialsConfigured: true,
    })
  }

  if (config.openrouter.apiKey) {
    candidates.push({
      id: 'openrouter-free',
      provider: 'openrouter',
      modelId: config.openrouter.model ?? 'openrouter/free',
      displayName: 'OpenRouter Free',
      credentialsConfigured: true,
    })
  }

  const compatible = config.openaiCompatible
  if (compatible.baseUrl) {
    candidates.push({
      id: 'openai-compatible',
      provider: 'openai-compatible',
      modelId: compatible.model ?? 'default',
      displayName: compatible.legacyProvider === 'openai' ? 'OpenAI' : 'OpenAI-compatible',
      credentialsConfigured: true,
    })
  }

  return candidates
}

interface AiRuntimeState {
  states: Map<string, AiCandidateState>
}

const globalForAi = globalThis as unknown as {
  __skoleadAiState__?: AiRuntimeState
}

function runtime(): AiRuntimeState {
  globalForAi.__skoleadAiState__ ??= { states: new Map() }
  return globalForAi.__skoleadAiState__
}

/**
 * Current candidates with merged runtime state, in the default attempt order.
 * Candidates newly appearing in the configuration start as `unchecked`.
 */
export function getCandidateStates(): AiCandidateState[] {
  const config = getAiConfig()
  const enabled = config.enabledSetting !== 'off'
  const state = runtime()
  const built = buildCandidates(config)
  const seen = new Set<string>()

  const result = built.map((candidate) => {
    seen.add(candidate.id)
    const existing = state.states.get(candidate.id)
    if (existing) {
      // Refresh the static description (model IDs can change with the env).
      existing.candidate = candidate
      return existing
    }
    return {
      candidate,
      enabled: true,
      health: 'unchecked',
      lastCheckedAt: null,
      latencyMs: null,
      failureReason: null,
      cooldownUntil: 0,
      probing: false,
    } satisfies AiCandidateState
  })

  // Drop candidates whose credentials disappeared.
  for (const id of state.states.keys()) {
    if (!seen.has(id)) state.states.delete(id)
  }
  for (const entry of result) state.states.set(entry.candidate.id, entry)

  if (!enabled) {
    // AI explicitly disabled: everything reports `disabled`.
    return result.map((entry) =>
      entry.health === 'disabled' ? entry : { ...entry, health: 'disabled' as AiHealthState },
    )
  }
  return result
}

/** Direct (mutable) access used by health updates and admin operations. */
export function getState(id: string): AiCandidateState | undefined {
  return runtime().states.get(id)
}

/** Marks a candidate disabled/enabled in memory (mirrors persisted prefs). */
export function setEnabled(id: string, enabled: boolean): void {
  const entry = runtime().states.get(id)
  if (!entry) return
  entry.enabled = enabled
  if (!enabled) {
    entry.health = 'disabled'
  } else if (entry.health === 'disabled') {
    entry.health = 'unchecked'
  }
}

/** Cooldown timestamps are kept in the same in-memory state. */
export function applyFailure(state: AiCandidateState, reason: string, rateLimited: boolean): void {
  state.health = rateLimited ? 'rate-limited' : 'unavailable'
  state.failureReason = reason
  state.lastCheckedAt = new Date().toISOString()
  state.cooldownUntil = Date.now() + (rateLimited ? RATE_LIMIT_COOLDOWN_MS : FAILURE_COOLDOWN_MS)
}

export function applySuccess(state: AiCandidateState, latencyMs: number): void {
  state.health = 'operational'
  state.failureReason = null
  state.lastCheckedAt = new Date().toISOString()
  state.latencyMs = latencyMs
  state.cooldownUntil = 0
}

export function applyChecking(state: AiCandidateState): void {
  state.health = 'checking'
}

/** True when the candidate may be attempted right now. */
export function isEligible(state: AiCandidateState): boolean {
  return state.enabled && state.health !== 'disabled' && Date.now() >= state.cooldownUntil
}

/** Test helper: clears all in-memory AI state. */
export function resetAiState(): void {
  globalForAi.__skoleadAiState__ = undefined
}
