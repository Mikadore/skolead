import { getLocale, getTranslations } from 'next-intl/server'

import { KnowledgeHeader } from '@/features/knowledge-base/components'
import { KnowledgeBaseBrowser } from '@/features/knowledge-base/knowledge-base-browser'
import { listKnowledgeBase } from '@/features/knowledge-base/queries'
import { localeSchema } from '@/i18n/config'
import { requirePagePayloadUser } from '@/server/auth/page'

export default async function KnowledgeBasePage() {
  const [user, localeValue, t] = await Promise.all([
    requirePagePayloadUser(),
    getLocale(),
    getTranslations('knowledgeBase'),
  ])
  const locale = localeSchema.parse(localeValue)
  const { topics, articles } = await listKnowledgeBase(locale, user)

  return (
    <div className="min-h-full bg-muted/50">
      <KnowledgeHeader
        eyebrow={`${t('title')} · ${t('items', { count: articles.length })}`}
        title={t('heading')}
        subtitle={t('subtitle')}
      />
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-8 lg:px-12">
        {topics.length === 0 ? (
          <p className="text-muted-foreground">{t('empty')}</p>
        ) : (
          <KnowledgeBaseBrowser topics={topics} articles={articles} />
        )}
      </div>
    </div>
  )
}
