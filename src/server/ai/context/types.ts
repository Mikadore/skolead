import type { User } from '@/payload-types'

import type { Locale } from '@/i18n/config'
import type { ContextDocument } from '@/schemas/ai-context'

/**
 * Core server-side context API for AI features.
 *
 * A feature plugs its data in by implementing `ContextSource` and listing it
 * in a `ContextProfile`; `prepareContext` turns a profile into options for
 * `streamText` or `generateText`. This module knows nothing about individual
 * features (no knowledge-base imports) - adding a source is a feature change.
 */

/** Who the request is for: access scope and answer language. */
export interface ContextScope {
  /** The authenticated Payload user record; sources enforce access with it. */
  user: User
  locale: Locale
}

/** One retrievable body of knowledge, such as the knowledge base. */
export interface ContextSource {
  /** Stable identifier, also the `source` value in tool calls. */
  id: string
  /** Human/model-readable description of what the source holds. */
  description: string
  /** Ranked documents matching the query, best first. */
  search(query: string, scope: ContextScope, options: { limit: number }): Promise<ContextDocument[]>
  /**
   * One document (or the passage at `offset`), `null` when unknown or not
   * accessible. `maxChars` caps the returned text.
   */
  get(
    docId: string,
    scope: ContextScope,
    options: { offset: number; maxChars: number },
  ): Promise<ContextDocument | null>
  /**
   * Always-included overview data (for a future user-profile source).
   * Optional; sources without it are never included automatically.
   */
  summarize?(scope: ContextScope): Promise<ContextDocument | null>
}

/** How a profile uses one source. */
export interface ContextProfileSource {
  source: ContextSource
  /** Retrieve matching documents automatically with every request. */
  auto?: { limit: number }
  /** Expose the source to the model through the generic knowledge tools. */
  tools?: boolean
  /** Lower numbers are filled into the budget first. */
  priority: number
}

/** One document pinned into the context of every request. */
export interface ContextPinnedDocument {
  sourceId: string
  docId: string
}

/**
 * Token budget of a request. It is an upper bound: `prepareContext` clamps it
 * to the limits of the candidates that can actually be tried.
 */
export interface ContextBudget {
  /** Whole request: instructions, retrieval, history, tool results, output. */
  contextTokens: number
  /** Chat history kept after trimming (the latest user message always stays). */
  historyTokens: number
  /** Shared cap for all tool results of one request. */
  toolResultTokens: number
  /** `maxOutputTokens` handed to the model call. */
  outputTokens: number
  /** Tool loop length; the last step answers without tools. */
  maxSteps: number
}

/** Feature-specific retrieval and behaviour rules for one AI feature. */
export interface ContextProfile {
  /** Behaviour rules for the model (persona, citation and language rules). */
  instructions: string
  sources: ContextProfileSource[]
  /** Documents always included, e.g. the article or lesson being viewed. */
  pinned?: ContextPinnedDocument[]
  budget: ContextBudget
}
