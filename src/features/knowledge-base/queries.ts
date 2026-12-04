import type { User } from '@/payload-types'
import { getPayloadClient } from '@/server/payload'
import type { Locale } from '@/i18n/config'
import { type ArticleContentType, TOOLS_TOPIC_SLUG } from '@/schemas/knowledge-base'

/** Article fields needed by listings and search; bodies are left out. */
export interface KnowledgeListItem {
  id: number
  href: string
  title: string
  summary: string | null
  searchText: string
  contentType: ArticleContentType
  source: string | null
  topicId: number
  keywords: string[]
  questions: string[]
  toolUrl: string | null
  toolAccess: string | null
}

export interface KnowledgeTopicSummary {
  id: number
  slug: string | null
  title: string
  description: string | null
  href: string | null
}

/** Address of an article: its slug when set, otherwise its id. */
export function articleHref(article: { id: number; slug?: string | null }): string {
  return `/knowledge-base/${article.slug ?? article.id}`
}

export async function listKnowledgeBase(locale: Locale, user: User) {
  const payload = await getPayloadClient()
  const [topics, articles] = await Promise.all([
    payload.find({
      collection: 'knowledge-topics',
      locale,
      sort: 'order',
      limit: 500,
      overrideAccess: false,
      user,
    }),
    payload.find({
      collection: 'articles',
      locale,
      sort: 'order',
      limit: 1000,
      depth: 0,
      overrideAccess: false,
      user,
      select: {
        slug: true,
        title: true,
        summary: true,
        body: true,
        contentType: true,
        source: true,
        topic: true,
        keywords: true,
        questions: true,
        tool: true,
      },
    }),
  ])

  const topicSummaries: KnowledgeTopicSummary[] = topics.docs.map((topic) => ({
    id: topic.id,
    slug: topic.slug ?? null,
    title: topic.title,
    description: topic.description ?? null,
    href: topic.slug === TOOLS_TOPIC_SLUG ? '/knowledge-base/tools' : null,
  }))
  const topicOrder = new Map(topicSummaries.map((topic, index) => [topic.id, index]))

  const items: KnowledgeListItem[] = articles.docs
    .map((article) => ({
      id: article.id,
      href: articleHref(article),
      title: article.title,
      summary: article.summary ?? null,
      searchText: article.body,
      contentType: article.contentType,
      source: article.source ?? null,
      topicId: typeof article.topic === 'object' ? article.topic.id : article.topic,
      keywords: article.keywords ?? [],
      questions: article.questions ?? [],
      toolUrl: article.tool?.url ?? null,
      toolAccess: article.tool?.access ?? null,
    }))
    // Group by topic order; articles are already sorted within a topic.
    .sort(
      (a, b) => (topicOrder.get(a.topicId) ?? Infinity) - (topicOrder.get(b.topicId) ?? Infinity),
    )

  return { topics: topicSummaries, articles: items }
}

/** Finds an article by slug or numeric id. */
export async function getKnowledgeArticle(idOrSlug: string, locale: Locale, user: User) {
  const payload = await getPayloadClient()
  const articleId = Number(idOrSlug)
  const byId = /^\d+$/.test(idOrSlug) && Number.isSafeInteger(articleId) && articleId > 0
  if (!byId && !/^[a-z0-9-]{1,80}$/.test(idOrSlug)) return null

  const result = await payload.find({
    collection: 'articles',
    where: byId ? { id: { equals: articleId } } : { slug: { equals: idOrSlug } },
    depth: 1,
    locale,
    limit: 1,
    overrideAccess: false,
    user,
  })
  return result.docs[0] ?? null
}

/** Small lexical knowledge index for grounding the onboarding assistant. */
export async function getKnowledgeContext(query: string, locale: Locale, user: User) {
  const payload = await getPayloadClient()
  const result = await payload.find({
    collection: 'articles',
    locale,
    sort: 'order',
    limit: 1000,
    overrideAccess: false,
    user,
  })
  const terms = [
    ...new Set(query.toLocaleLowerCase(locale).match(/[\p{L}\p{N}+#.]+/gu) ?? []),
  ].filter((term) => term.length > 2)
  if (!terms.length) return ''

  const matches = result.docs
    .map((article) => {
      const keywords = Array.isArray(article.keywords) ? article.keywords.join(' ') : ''
      const searchable =
        `${article.title} ${article.summary ?? ''} ${keywords} ${(article.questions ?? []).join(' ')} ${article.body}`.toLocaleLowerCase(
          locale,
        )
      const score = terms.reduce((total, term) => total + (searchable.includes(term) ? 1 : 0), 0)
      return { article, score }
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)

  return matches
    .map(({ article }) => `## ${article.title}\n${article.body}`)
    .join('\n\n')
    .slice(0, 16_000)
}

/** The tools topic and its articles, for the tools overview page. */
export async function getToolsOverview(locale: Locale, user: User) {
  const { topics, articles } = await listKnowledgeBase(locale, user)
  const topic = topics.find((candidate) => candidate.slug === TOOLS_TOPIC_SLUG)
  if (!topic) return null
  return {
    topic,
    tools: articles.filter(
      (article) => article.topicId === topic.id && article.contentType === 'tool',
    ),
  }
}
