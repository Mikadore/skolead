import { tool, type Tool } from 'ai'
import { z } from 'zod'

import {
  readDocumentInputSchema,
  searchKnowledgeInputSchema,
  type ContextDocument,
  type ContextToolError,
  type ReadDocumentInput,
  type ReadDocumentOutput,
  type SearchKnowledgeInput,
  type SearchKnowledgeOutput,
} from '@/schemas/ai-context'

import { budgetChars, estimateTokens } from './budget'
import type { ContextProfileSource, ContextScope } from './types'

/**
 * The two generic knowledge tools, `searchKnowledge` and `readDocument`.
 *
 * They are built per request against the sources the profile marks as
 * `tools: true` and share one per-request result budget: when a result would
 * push the accumulated tool output over the budget, the tool returns an error
 * result instead of throwing, so the loop can still finish with an answer.
 */

/** A document reference without the full text (search results, UI lists). */
export type ContextDocumentRef = Omit<ContextDocument, 'content'>

/** A tool whose `execute` is known to be present (built with `tool()`). */
type Executable<T extends Tool> = T & { execute: NonNullable<T['execute']> }

const SEARCH_RESULT_LIMIT = 4

/** Shared per-request tool result budget state. */
export interface ContextToolBudget {
  usedTokens: number
}

/**
 * The typed tool set returned by `createContextTools`. A type alias (not an
 * interface) so it stays assignable to the SDK's `ToolSet` index signature.
 */
export type ContextToolSet = {
  searchKnowledge: Executable<Tool<SearchKnowledgeInput, SearchKnowledgeOutput>>
  readDocument: Executable<Tool<ReadDocumentInput, ReadDocumentOutput>>
}

export interface ContextTools {
  tools: ContextToolSet
  budget: ContextToolBudget
}

/** Copies a document into its reference form (without the full text). */
export function toDocumentRef(document: ContextDocument): ContextDocumentRef {
  return {
    sourceId: document.sourceId,
    id: document.id,
    title: document.title,
    ...(document.url ? { url: document.url } : {}),
    excerpt: document.excerpt,
    ...(document.metadata ? { metadata: document.metadata } : {}),
    truncated: document.truncated,
  }
}

/**
 * Builds the knowledge tools for the given sources. Returns `undefined` when
 * no source is exposed through tools, so the request simply runs without
 * them.
 */
export function createContextTools(options: {
  entries: ContextProfileSource[]
  scope: ContextScope
  maxTotalTokens: number
}): ContextTools | undefined {
  const entries = options.entries.filter((entry) => entry.tools)
  if (entries.length === 0) return undefined

  const sources = entries.map((entry) => entry.source)
  const sourceIds = sources.map((source) => source.id)
  const scope = options.scope
  const budget: ContextToolBudget = { usedTokens: 0 }

  const sourceIdSchema = z
    .string()
    .min(1)
    .max(100)
    .refine(
      (value) => sourceIds.includes(value),
      `Unknown source; use one of: ${sourceIds.join(', ')}`,
    )

  /** True when the text still fits in the shared result budget. */
  function fits(text: string): boolean {
    return budget.usedTokens + estimateTokens(text) <= options.maxTotalTokens
  }

  function budgetError(): { error: ContextToolError } {
    return {
      error: {
        code: 'budget-exhausted',
        message: 'The tool result budget for this request is used up; answer from what you have.',
      },
    }
  }

  const tools: ContextToolSet = {
    searchKnowledge: tool({
      description:
        'Search the application knowledge sources for documents relevant to the query. ' +
        `Available sources: ${sourceIds.join(', ')}. ` +
        'Many Czech ("cs") articles contain English text: if a search finds nothing, retry with English keywords.',
      inputSchema: searchKnowledgeInputSchema.extend({ source: sourceIdSchema.optional() }),
      execute: async ({ query, source }): Promise<SearchKnowledgeOutput> => {
        const selected = source ? sources.filter((candidate) => candidate.id === source) : sources
        const perSource = await Promise.all(
          selected.map((candidate) =>
            candidate.search(query, scope, { limit: SEARCH_RESULT_LIMIT }),
          ),
        )
        // Round-robin the per-source rankings so several sources interleave.
        const results: ContextDocumentRef[] = []
        for (let rank = 0; rank < SEARCH_RESULT_LIMIT; rank++) {
          for (const docs of perSource) {
            const doc = docs[rank]
            if (doc) results.push(toDocumentRef(doc))
          }
        }
        const text = JSON.stringify({ query, results })
        if (!fits(text)) {
          budget.usedTokens = options.maxTotalTokens
          return budgetError()
        }
        budget.usedTokens += estimateTokens(text)
        return { query, results }
      },
    }),
    readDocument: tool({
      description:
        'Read more of a knowledge source document after a search, starting at a character offset. ' +
        'Use it when a search excerpt looks promising but is incomplete.',
      inputSchema: readDocumentInputSchema.extend({ source: sourceIdSchema }),
      execute: async ({ source, id, offset }): Promise<ReadDocumentOutput> => {
        const selected = sources.find((candidate) => candidate.id === source)
        if (!selected) {
          return { error: { code: 'not-found', message: `Unknown source: ${source}` } }
        }
        const remainingTokens = Math.max(0, options.maxTotalTokens - budget.usedTokens)
        const document = await selected.get(id, scope, {
          offset: offset ?? 0,
          maxChars: budgetChars(remainingTokens),
        })
        if (!document) {
          return {
            error: { code: 'not-found', message: `No document with id ${id} in ${source}` },
          }
        }
        const text = JSON.stringify(document)
        if (!fits(text)) return budgetError()
        budget.usedTokens += estimateTokens(text)
        return { document }
      },
    }),
  }

  return { tools, budget }
}
