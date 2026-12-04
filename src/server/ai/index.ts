import { isAiEnabled, getAiConfig } from '@/server/config'

import { AiNotConfiguredError, AiUnavailableError } from './errors'
import { getModelLimits, candidateMeetsRequirements } from './capabilities'
import { probeAll, probeCandidate } from './health'
import { resetModelCache } from './models'
import { getCandidateStates, getState, isEligible, resetAiState, setEnabled } from './registry'
import { getAiModel, type AiModelOptions } from './routed-model'
import { getAttemptOrder, savePrefs, type AiRoutingPrefs } from './routing'
import type {
  AiCandidate,
  AiCandidateSelection,
  AiCandidateState,
  AiHealthState,
  AiModelLimits,
  AiModelRequirements,
  AiProviderKind,
} from './types'

/**
 * Public AI subsystem entry point.
 *
 * Application features only need `getAiModel()`:
 *
 *   const result = await generateText({ model: await getAiModel(), prompt })
 *
 * Everything else (provider configuration, credentials, health, fallback) is
 * handled here. This module is server-only and must never be imported by
 * client components.
 */

export { AiNotConfiguredError, AiUnavailableError }
export { getAiModel, type AiModelOptions }
export { getModelLimits, candidateMeetsRequirements }
export type {
  AiRoutingPrefs,
  AiCandidate,
  AiCandidateSelection,
  AiModelLimits,
  AiModelRequirements,
}

/** A candidate as exposed to administrators (no secrets). */
export interface AiCandidateOverview {
  id: string
  provider: AiProviderKind
  modelId: string
  displayName: string
  credentialsConfigured: boolean
  enabled: boolean
  health: AiHealthState
  lastCheckedAt: string | null
  latencyMs: number | null
  failureReason: string | null
  /** 1-based position in the effective attempt order. */
  attemptOrder: number
  /** Whether routing would use this candidate right now. */
  eligible: boolean
}

export interface AiOverview {
  /** AI subsystem is enabled and at least one candidate is configured. */
  available: boolean
  /** True when at least one configured candidate is currently usable. */
  hasOperational: boolean
  candidates: AiCandidateOverview[]
}

/** Full administrator-facing AI overview in effective attempt order. */
export async function getAiOverview(): Promise<AiOverview> {
  const states = await getAttemptOrder()
  const configured = states.filter((state) => state.candidate.credentialsConfigured)
  return {
    available: configured.length > 0 && isAiEnabled(getAiConfig()),
    hasOperational: configured.some((state) => state.health === 'operational'),
    candidates: states.map((state, index) => ({
      id: state.candidate.id,
      provider: state.candidate.provider,
      modelId: state.candidate.modelId,
      displayName: state.candidate.displayName,
      credentialsConfigured: state.candidate.credentialsConfigured,
      enabled: state.enabled,
      health: state.health,
      lastCheckedAt: state.lastCheckedAt,
      latencyMs: state.latencyMs,
      failureReason: state.failureReason,
      attemptOrder: index + 1,
      eligible: isEligible(state),
    })),
  }
}

/**
 * Cheap public status for UI gating (no database access). Shape is kept
 * compatible with the original scaffold: { enabled, model, provider }.
 */
export function getPublicAiStatus(): {
  enabled: boolean
  model: string | null
  provider: string | null
} {
  let enabled: boolean
  try {
    enabled = isAiEnabled(getAiConfig())
  } catch {
    enabled = false
  }
  const first = enabled
    ? getCandidateStates().find((state) => state.candidate.credentialsConfigured && state.enabled)
    : undefined
  return {
    enabled: Boolean(first),
    model: first?.candidate.modelId ?? null,
    provider: first?.candidate.provider ?? null,
  }
}

/** Rechecks all configured candidates concurrently. */
export async function recheckAllCandidates(): Promise<void> {
  await probeAll()
}

/** Rechecks one candidate; returns false when the id is unknown. */
export async function recheckCandidate(id: string): Promise<boolean> {
  if (!getState(id)) return false
  await probeCandidate(id)
  return true
}

/**
 * Persists new routing preferences and mirrors the enabled flags into the
 * in-memory state, so changes apply immediately.
 */
export async function updateRoutingPrefs(prefs: AiRoutingPrefs): Promise<void> {
  await savePrefs(prefs)
  for (const entry of prefs.candidates) {
    setEnabled(entry.id, entry.enabled)
  }
}

/** Current persisted preference snapshot (defaults when nothing is stored). */
export async function getRoutingPrefs(): Promise<AiRoutingPrefs> {
  const states = await getAttemptOrder()
  return {
    candidates: states.map((state) => ({ id: state.candidate.id, enabled: state.enabled })),
  }
}

/**
 * Non-blocking startup probe. Runs at most once per process; never throws
 * and never blocks startup. Skipped during production builds.
 */
export function startupProbe(): void {
  const globalForProbe = globalThis as unknown as { __skoleadAiProbeStarted__?: boolean }
  if (globalForProbe.__skoleadAiProbeStarted__) return
  globalForProbe.__skoleadAiProbeStarted__ = true
  void probeAll().catch(() => {
    // Probes record their own failures; nothing to propagate.
  })
}

/** Test helper: clears all in-memory AI state and cached provider clients. */
export function resetAiStateForTests(): void {
  resetAiState()
  resetModelCache()
}

export type { AiCandidateState, AiHealthState, AiProviderKind }
