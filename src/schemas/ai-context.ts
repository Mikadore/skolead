import { z } from 'zod'

/**
 * Shared contracts for the AI context layer: documents retrieved from
 * knowledge sources. Used by the server context API, the chat tools and the
 * chat UI (message metadata and "sources consulted" lists).
 */

/** One document (or passage) retrieved from a knowledge source. */
export const contextDocumentSchema = z.object({
  /** Identifier of the source the document came from. */
  sourceId: z.string().min(1),
  /** Document identifier within the source (slug or numeric id). */
  id: z.string().min(1),
  title: z.string().min(1),
  /** App-relative address (e.g. /knowledge-base/<slug>) when one exists. */
  url: z.string().max(2_000).optional(),
  /** Short passage for search results and UI lists. */
  excerpt: z.string(),
  /** The text handed to the model; empty for reference-only search results. */
  content: z.string(),
  /** Free-form string details, e.g. content type or topic title. */
  metadata: z.record(z.string(), z.string()).optional(),
  /** True when the text was cut to fit a size limit. */
  truncated: z.boolean(),
})

export type ContextDocument = z.infer<typeof contextDocumentSchema>

/**
 * A document reference without the full text: what the chat UI needs for
 * message metadata and source lists.
 */
export const contextDocumentRefSchema = contextDocumentSchema
  .omit({ content: true, excerpt: true })
  .extend({ excerpt: z.string().max(400).optional() })

export type ContextDocumentRef = z.infer<typeof contextDocumentRefSchema>

/** Error shape returned by context tools instead of throwing. */
export const contextToolErrorSchema = z.object({
  code: z.enum(['not-found', 'budget-exhausted']),
  message: z.string(),
})

export type ContextToolError = z.infer<typeof contextToolErrorSchema>

/** Input schema of the `searchKnowledge` tool (source list set per profile). */
export const searchKnowledgeInputSchema = z.object({
  query: z.string().min(1).max(300).describe('Search words, ideally in English'),
  source: z.string().min(1).max(100).optional(),
})

/** Input schema of the `readDocument` tool. */
export const readDocumentInputSchema = z.object({
  source: z.string().min(1).max(100),
  id: z.string().min(1).max(200),
  offset: z
    .number()
    .int()
    .min(0)
    .max(1_000_000)
    .optional()
    .describe('Character offset into the document, from a previous read'),
})

export type SearchKnowledgeInput = z.infer<typeof searchKnowledgeInputSchema>
export type ReadDocumentInput = z.infer<typeof readDocumentInputSchema>

/** Output of the `searchKnowledge` tool: ranked references, or an error. */
export const searchKnowledgeOutputSchema = z.union([
  z.object({
    query: z.string(),
    results: z.array(contextDocumentSchema.omit({ content: true })),
  }),
  z.object({ error: contextToolErrorSchema }),
])

/** Output of the `readDocument` tool: one document, or an error. */
export const readDocumentOutputSchema = z.union([
  z.object({ document: contextDocumentSchema }),
  z.object({ error: contextToolErrorSchema }),
])

export type SearchKnowledgeOutput = z.infer<typeof searchKnowledgeOutputSchema>
export type ReadDocumentOutput = z.infer<typeof readDocumentOutputSchema>
