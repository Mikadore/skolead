import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getLocale, getTranslations } from 'next-intl/server'
import { ArrowLeft, ArrowRight, ExternalLink, KeyRound } from 'lucide-react'

import { PlaceholderBadge } from '@/components/placeholder-badge'
import { Button } from '@/components/ui/button'
import { ContentTypeIcon, KnowledgeHeader } from '@/features/knowledge-base/components'
import { getToolsOverview } from '@/features/knowledge-base/queries'
import { localeSchema } from '@/i18n/config'
import { requirePagePayloadUser } from '@/server/auth/page'

/** Overview of internal tools: what each is for, how to get access, where to open it. */
export default async function ToolsOverviewPage() {
  const [user, localeValue, t] = await Promise.all([
    requirePagePayloadUser(),
    getLocale(),
    getTranslations('knowledgeBase'),
  ])
  const locale = localeSchema.parse(localeValue)
  const overview = await getToolsOverview(locale, user)
  if (!overview) notFound()
  const { topic, tools } = overview

  return (
    <div className="min-h-full bg-muted/50">
      <KnowledgeHeader
        eyebrow={`${t('title')} · ${t('items', { count: tools.length })}`}
        title={topic.title}
        subtitle={topic.description}
      >
        <Link
          href="/knowledge-base"
          className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-sidebar-foreground/80 underline-offset-4 hover:text-sidebar-foreground hover:underline"
        >
          <ArrowLeft aria-hidden className="size-4" />
          {t('back')}
        </Link>
      </KnowledgeHeader>

      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-8 lg:px-12">
        <p className="mb-5 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <PlaceholderBadge />
          {t('tools.placeholderNote')}
        </p>
        <ul className="grid gap-4 md:grid-cols-2">
          {tools.map((tool) => {
            const external = tool.toolUrl ? /^https?:\/\//.test(tool.toolUrl) : false
            return (
              <li key={tool.id} className="flex flex-col gap-4 rounded-2xl bg-card p-5 shadow-xs">
                <div className="flex items-start gap-3">
                  <ContentTypeIcon type={tool.contentType} />
                  <div className="min-w-0">
                    <h2 className="font-semibold">{tool.title}</h2>
                    {tool.summary ? (
                      <p className="mt-0.5 text-sm text-muted-foreground">{tool.summary}</p>
                    ) : null}
                  </div>
                </div>
                {tool.toolAccess ? (
                  <div className="rounded-xl bg-muted/70 p-3 text-sm">
                    <p className="flex items-center gap-1.5 font-semibold">
                      <KeyRound aria-hidden className="size-4" />
                      {t('tools.access')}
                    </p>
                    <p className="mt-1 text-muted-foreground">{tool.toolAccess}</p>
                  </div>
                ) : null}
                <div className="mt-auto flex flex-wrap gap-2">
                  {tool.toolUrl ? (
                    <Button asChild size="sm" className="rounded-full">
                      <a
                        href={tool.toolUrl}
                        target={external ? '_blank' : undefined}
                        rel={external ? 'noreferrer' : undefined}
                      >
                        {t('tools.open')}
                        <ExternalLink aria-hidden />
                      </a>
                    </Button>
                  ) : null}
                  <Button asChild size="sm" variant="outline" className="rounded-full">
                    <Link href={tool.href}>
                      {t('tools.guide')}
                      <ArrowRight aria-hidden />
                    </Link>
                  </Button>
                </div>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
