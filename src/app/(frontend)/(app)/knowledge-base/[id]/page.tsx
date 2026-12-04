import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getLocale, getTranslations } from 'next-intl/server'

import { Markdown } from '@/features/knowledge-base/markdown'
import { getKnowledgeArticle } from '@/features/knowledge-base/queries'
import { localeSchema } from '@/i18n/config'
import { requirePagePayloadUser } from '@/server/auth/page'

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

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <Link
        href="/knowledge-base"
        className="text-sm font-medium text-primary underline-offset-4 hover:underline"
      >
        ← {t('back')}
      </Link>
      <article className="mt-6">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{article.title}</h1>
        {video?.url ? (
          <video
            controls
            preload="metadata"
            className="mt-7 w-full rounded-xl bg-black"
            src={video.url}
          >
            {t('videoUnsupported')}
          </video>
        ) : null}
        <div className="mt-8">
          <Markdown>{article.body}</Markdown>
        </div>
        {article.links && article.links.length > 0 ? (
          <section className="mt-10 border-t pt-6">
            <h2 className="text-xl font-semibold">{t('relatedLinks')}</h2>
            <ul className="mt-3 flex flex-col gap-2">
              {article.links.map((link, index) => (
                <li key={`${link.url}-${index}`}>
                  <a
                    href={link.url}
                    className="text-primary underline-offset-4 hover:underline"
                    rel={link.url.startsWith('http') ? 'noreferrer' : undefined}
                    target={link.url.startsWith('http') ? '_blank' : undefined}
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </article>
    </main>
  )
}
