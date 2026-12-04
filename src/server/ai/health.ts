import { generateText } from 'ai'

import { recordFailure } from './errors'
import { getModelForCandidate } from './models'
import { applyChecking, applySuccess, getCandidateStates, getState } from './registry'
import type { AiCandidateState } from './types'

/**
 * Real inference health probes.
 *
 * Each probe sends a tiny generation request ("Reply with OK.") through the
 * AI SDK with no retries and a hard timeout, then records the outcome in the
 * in-memory health state. Probes run concurrently and are deduplicated per
 * candidate (`probing` flag).
 */

const PROBE_TIMEOUT_MS = 15_000
/** Enough output tokens for reasoning models that "think" before answering. */
const PROBE_MAX_OUTPUT_TOKENS = 1_024
const PROBE_PROMPT = 'Reply with OK.'

/** Probes one candidate with a real inference request. */
export async function probeCandidate(id: string): Promise<void> {
  const state = getState(id)
  if (!state || !state.candidate.credentialsConfigured || state.probing) return

  state.probing = true
  applyChecking(state)
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS)
  const startedAt = Date.now()
  try {
    await generateText({
      model: getModelForCandidate(state.candidate),
      prompt: PROBE_PROMPT,
      maxOutputTokens: PROBE_MAX_OUTPUT_TOKENS,
      maxRetries: 0,
      abortSignal: controller.signal,
    })
    applySuccess(state, Date.now() - startedAt)
  } catch (error) {
    recordFailure(state, error)
  } finally {
    clearTimeout(timer)
    state.probing = false
  }
}

/** Probes every configured, enabled candidate concurrently. */
export async function probeAll(): Promise<void> {
  const targets = getCandidateStates().filter(
    (state: AiCandidateState) => state.candidate.credentialsConfigured && state.enabled,
  )
  await Promise.all(targets.map((state) => probeCandidate(state.candidate.id)))
}
