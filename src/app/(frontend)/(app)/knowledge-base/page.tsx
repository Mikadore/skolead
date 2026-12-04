import Link from 'next/link'
import { getLocale, getTranslations } from 'next-intl/server'

import { listTopicsWithArticles } from '@/features/knowledge-base/queries'
import { localeSchema } from '@/i18n/config'
import { requirePagePayloadUser } from '@/server/auth/page'

export default async function KnowledgeBasePage() {
  const [user, localeValue, t] = await Promise.all([
    requirePagePayloadUser(),
    getLocale(),
    getTranslations('knowledgeBase'),
  ])
  const locale = localeSchema.parse(localeValue)
  const topics = await listTopicsWithArticles(locale, user)

  return (
    <main>
      <h1>{t('title')}</h1>
      {topics.length === 0 ? (
        <p>{t('empty')}</p>
      ) : (
        <ul>
          {topics.map((topic) => (
            <li key={topic.id}>
              <h2>{topic.title}</h2>
              <ul>
                {topic.articles.map((article) => (
                  <li key={article.id}>
                    <Link href={`/knowledge-base/${article.id}`}>{article.title}</Link>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
