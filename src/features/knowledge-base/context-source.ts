import type { ContextSource } from '@/server/ai/context/types'
import type { Locale } from '@/i18n/config'
import type { User as PayloadUser } from '@/payload-types'

import {
  EXCERPT_CHARS,
  PASSAGE_CHARS,
  rankArticles,
  toContextDocument,
  type SearchableArticle,
} from './search'
import { articleHref, getKnowledgeArticle, listKnowledgeBase } from './queries'

/** Stable source identifier, also the `source` value in tool calls. */
export const KNOWLEDGE_BASE_SOURCE_ID = 'knowledge-base'

/**
 * The knowledge base as an AI context source.
 *
 * Access stays with Payload: every read runs through the Local API with
 * `overrideAccess: false` and the requesting user, so the source can never
 * surface an article the user could not open themselves. Articles have no
 * drafts; any signed-in user may read them.
 */
export const knowledgeBaseContextSource: ContextSource = {
  id: KNOWLEDGE_BASE_SOURCE_ID,
  description:
    'Leadership onboarding knowledge base: lessons, documents, presentations, links and tool guides, localized in English and Czech.',

  async search(query, scope, { limit }) {
    const articles = await searchableArticles(scope.locale, scope.user)
    return rankArticles(articles, query)
      .slice(0, limit)
      .map(({ article }) =>
        toContextDocument(article, query, {
          sourceId: KNOWLEDGE_BASE_SOURCE_ID,
          maxChars: PASSAGE_CHARS,
        }),
      )
  },

  async get(docId, scope, { offset, maxChars }) {
    const article = await getKnowledgeArticle(docId, scope.locale, scope.user)
    if (!article || offset >= article.body.length) return null

    const content = article.body.slice(offset, offset + maxChars)
    const topic = topicTitle(article)
    return {
      sourceId: KNOWLEDGE_BASE_SOURCE_ID,
      id: docId,
      title: article.title,
      url: articleHref(article),
      excerpt: content.slice(0, EXCERPT_CHARS),
      content,
      metadata: {
        contentType: article.contentType,
        ...(topic ? { topic } : {}),
        ...(article.source ? { source: article.source } : {}),
        ...(article.tool?.url ? { toolUrl: article.tool.url } : {}),
      },
      truncated: offset + content.length < article.body.length,
    }
  },
}

/** Articles of one locale, ready for ranking. */
async function searchableArticles(locale: Locale, user: PayloadUser): Promise<SearchableArticle[]> {
  const { topics, articles } = await listKnowledgeBase(locale, user)
  const topicTitles = new Map(topics.map((topic) => [topic.id, topic.title]))
  return articles.map((article) => ({
    id: article.id,
    href: article.href,
    title: article.title,
    summary: article.summary,
    body: article.searchText,
    topicTitle: topicTitles.get(article.topicId) ?? null,
    keywords: article.keywords,
    questions: article.questions,
    contentType: article.contentType,
    source: article.source,
  }))
}

function topicTitle(article: { topic: number | { title?: string } }): string | null {
  return typeof article.topic === 'object' ? (article.topic.title ?? null) : null
}
