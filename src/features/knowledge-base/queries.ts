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
