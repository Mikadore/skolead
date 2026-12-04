import type { User } from '@/payload-types'
import { getPayloadClient } from '@/server/payload'
import type { Locale } from '@/i18n/config'

export async function listTopicsWithArticles(locale: Locale, user: User) {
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
      overrideAccess: false,
      user,
    }),
  ])

  return topics.docs.map((topic) => ({
    ...topic,
    articles: articles.docs.filter((article) => {
      const topicId = typeof article.topic === 'object' ? article.topic.id : article.topic
      return topicId === topic.id
    }),
  }))
}

export async function getKnowledgeArticle(id: string, locale: Locale, user: User) {
  const payload = await getPayloadClient()
  const articleId = Number(id)
  if (!Number.isSafeInteger(articleId) || articleId < 1) return null

  const result = await payload.find({
    collection: 'articles',
    where: { id: { equals: articleId } },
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
        `${article.title} ${article.summary ?? ''} ${keywords} ${article.body}`.toLocaleLowerCase(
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
