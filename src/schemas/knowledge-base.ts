import { z } from 'zod'

/**
 * Shared knowledge base contracts: used by the Payload collections, the
 * knowledge base seed and the learner UI.
 */

/** What kind of item an article is; drives the filter chips and icons. */
export const articleContentTypes = ['lesson', 'document', 'presentation', 'link', 'tool'] as const

export const articleContentTypeSchema = z.enum(articleContentTypes)

export type ArticleContentType = z.infer<typeof articleContentTypeSchema>

/** Lowercase words separated by single hyphens, e.g. `microsoft-teams`. */
export const slugSchema = z
  .string()
  .min(1)
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, digits and single hyphens.')

/** Slug of the topic that has its own overview page at /knowledge-base/tools. */
export const TOOLS_TOPIC_SLUG = 'tools'
