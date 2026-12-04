import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getLocale, getTranslations } from 'next-intl/server'
import { ArrowLeft, ExternalLink, KeyRound } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ContentTypeIcon, KnowledgeHeader } from '@/features/knowledge-base/components'
import { Markdown } from '@/features/knowledge-base/markdown'
import { getKnowledgeArticle } from '@/features/knowledge-base/queries'
import { localeSchema } from '@/i18n/config'
import { TOOLS_TOPIC_SLUG } from '@/schemas/knowledge-base'
import { requirePagePayloadUser } from '@/server/auth/page'

/** `id` is an article slug or its numeric id. */
export default async function KnowledgeArticlePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const [{ id }, user, localeValue, t] = await Promise.all([
    params,
    requirePagePayloadUser(),
    getLocale(),
    getTranslations('knowledgeBase'),
  ])
  const locale = localeSchema.parse(localeValue)
  const article = await getKnowledgeArticle(id, locale, user)
  if (!article) notFound()

  const video = typeof article.video === 'object' && article.video ? article.video : null
  const topic = typeof article.topic === 'object' ? article.topic : null
  const isTool = topic?.slug === TOOLS_TOPIC_SLUG
  const toolUrl = article.contentType === 'tool' ? article.tool?.url : null
  const external = (url: string) => /^https?:\/\//.test(url)

  return (
    <div className="min-h-full bg-muted/50">
      <KnowledgeHeader
        eyebrow={[topic?.title, article.source].filter(Boolean).join(' · ')}
        title={article.title}
        subtitle={article.summary}
      >
        <Link
          href={isTool ? '/knowledge-base/tools' : '/knowledge-base'}
          className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-sidebar-foreground/80 underline-offset-4 hover:text-sidebar-foreground hover:underline"
        >
          <ArrowLeft aria-hidden className="size-4" />
          {isTool ? t('tools.back') : t('back')}
        </Link>
      </KnowledgeHeader>

      <div className="mx-auto grid w-full max-w-5xl gap-6 px-4 py-8 sm:px-8 lg:grid-cols-[minmax(0,1fr)_16rem] lg:px-12">
        <article className="min-w-0 rounded-2xl bg-card p-5 shadow-xs sm:p-8">
          {video?.url ? (
            <video
              controls
              preload="metadata"
              className="mb-8 aspect-video w-full rounded-xl bg-black"
              src={video.url}
            >
              {t('videoUnsupported')}
            </video>
          ) : null}
          <Markdown>{article.body}</Markdown>
        </article>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-6 lg:self-start">
          <section className="flex flex-col gap-3 rounded-2xl bg-card p-5 shadow-xs">
            <div className="flex items-center gap-3">
              <ContentTypeIcon type={article.contentType} />
              <Badge variant="secondary" className="rounded-full px-2.5 font-semibold">
                {t(`typeLabels.${article.contentType}`)}
              </Badge>
            </div>
            {toolUrl ? (
              <Button asChild className="mt-1 rounded-full">
                <a
                  href={toolUrl}
                  target={external(toolUrl) ? '_blank' : undefined}
                  rel={external(toolUrl) ? 'noreferrer' : undefined}
                >
                  {t('tools.open')}
                  <ExternalLink aria-hidden />
                </a>
              </Button>
            ) : null}
            {article.tool?.access && article.contentType === 'tool' ? (
              <div className="text-sm">
                <p className="flex items-center gap-1.5 font-semibold">
                  <KeyRound aria-hidden className="size-4" />
                  {t('tools.access')}
                </p>
                <p className="mt-1 text-muted-foreground">{article.tool.access}</p>
              </div>
            ) : null}
          </section>

          {article.links && article.links.length > 0 ? (
            <section className="rounded-2xl bg-card p-5 shadow-xs">
              <h2 className="text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">
                {t('relatedLinks')}
              </h2>
              <ul className="mt-3 flex flex-col gap-2 text-sm">
                {article.links.map((link, index) => (
                  <li key={`${link.url}-${index}`}>
                    <a
                      href={link.url}
                      className="font-medium text-primary underline-offset-4 hover:underline"
                      rel={external(link.url) ? 'noreferrer' : undefined}
                      target={external(link.url) ? '_blank' : undefined}
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {article.keywords && article.keywords.length > 0 ? (
            <section className="rounded-2xl bg-card p-5 shadow-xs">
              <h2 className="text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">
                {t('keywords')}
              </h2>
              <ul className="mt-3 flex flex-wrap gap-1.5">
                {article.keywords.map((keyword) => (
                  <li key={keyword}>
                    <Badge variant="outline" className="rounded-full">
                      {keyword}
                    </Badge>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </aside>
      </div>
    </div>
  )
}
