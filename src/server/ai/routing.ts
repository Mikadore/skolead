import type { AiCandidateState } from './types'

/**
 * Attempt-order resolution.
 *
 * The administrator's order and enabled flags live in the Payload
 * `ai-routing` global (managed from the admin dashboard). They are read per
 * request so changes apply immediately. Any read failure falls back to the
 * default order, so AI keeps working without a database.
 */

/** Shape of the persisted `ai-routing` global. */
export interface AiRoutingPrefs {
  candidates: Array<{ id: string; enabled: boolean }>
}

const DEFAULT_ORDER = [
  'gemini-flash-lite',
  'gemini-flash',
  'groq-gpt-oss-120b',
  'openrouter-nemotron-3-ultra-free',
  'openai-compatible',
]

/**
 * Ordered candidates: persisted order first (skipping unknown ids), then any
 * new candidates in their default position order.
 */
export async function getAttemptOrder(): Promise<AiCandidateState[]> {
  const { getCandidateStates } = await import('./registry')
  const states = getCandidateStates()
  const byId = new Map(states.map((state) => [state.candidate.id, state]))

  const prefs = await loadPrefs()
  const ordered: AiCandidateState[] = []
  const used = new Set<string>()

  if (prefs) {
    for (const entry of prefs.candidates) {
      const state = byId.get(entry.id)
      if (state && !used.has(entry.id)) {
        state.enabled = entry.enabled
        used.add(entry.id)
        ordered.push(state)
      }
    }
  }

  // Candidates missing from the stored preferences keep their default
  // relative order and default to enabled.
  for (const id of DEFAULT_ORDER) {
    const state = byId.get(id)
    if (state && !used.has(id)) {
      used.add(id)
      ordered.push(state)
    }
  }
  for (const [id, state] of byId) {
    if (!used.has(id)) ordered.push(state)
  }

  return ordered
}

/**
 * Reads the persisted preferences through the Payload Local API. Server-only:
 * uses a lazy import so modules that do not need persistence (probe scripts,
 * instrumentation) can run without a database. Returns null on any failure.
 */
async function loadPrefs(): Promise<AiRoutingPrefs | null> {
  try {
    const { getPayloadClient } = await import('@/server/payload')
    const payload = await getPayloadClient()
    const global = await payload.findGlobal({
      slug: 'ai-routing',
      overrideAccess: true,
    })
    const candidates = (global as { candidates?: unknown }).candidates
    if (!Array.isArray(candidates)) return null
    const parsed = candidates.filter(
      (entry): entry is { id: string; enabled: boolean } =>
        typeof entry === 'object' &&
        entry !== null &&
        typeof (entry as { id?: unknown }).id === 'string' &&
        typeof (entry as { enabled?: unknown }).enabled === 'boolean',
    )
    return { candidates: parsed }
  } catch {
    return null
  }
}

/** Persists the given order/enabled flags. Throws on persistence failure. */
export async function savePrefs(prefs: AiRoutingPrefs): Promise<void> {
  const { getPayloadClient } = await import('@/server/payload')
  const payload = await getPayloadClient()
  await payload.updateGlobal({
    slug: 'ai-routing',
    data: { candidates: prefs.candidates },
    overrideAccess: true,
  })
}
