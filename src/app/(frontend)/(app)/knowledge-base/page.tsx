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
    <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t('title')}</h1>
      {topics.length === 0 ? (
        <p className="mt-6 text-muted-foreground">{t('empty')}</p>
      ) : (
        <div className="mt-8 flex flex-col gap-10">
          {topics.map((topic) => (
            <section key={topic.id} className="flex flex-col gap-3">
              <h2 className="text-xl font-semibold tracking-tight">{topic.title}</h2>
              {topic.description ? (
                <p className="leading-relaxed text-muted-foreground">{topic.description}</p>
              ) : null}
              {topic.articles.length ? (
                <ul className="flex flex-col divide-y rounded-xl border">
                  {topic.articles.map((article) => (
                    <li key={article.id} className="px-4 py-3">
                      <Link
                        href={`/knowledge-base/${article.id}`}
                        className="font-medium text-primary underline-offset-4 hover:underline"
                      >
                        {article.title}
                      </Link>
                      {article.summary ? (
                        <p className="mt-1 text-sm text-muted-foreground">{article.summary}</p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>
          ))}
        </div>
      )}
    </main>
  )
}
