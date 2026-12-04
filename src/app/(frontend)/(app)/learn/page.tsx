import Link from 'next/link'
import { ArrowRight, BookOpen, Clock } from 'lucide-react'
import { getLocale, getTranslations } from 'next-intl/server'

import { localeSchema } from '@/i18n/config'
import { requirePagePayloadUser } from '@/server/auth/page'
import { getPayloadClient } from '@/server/payload'

export default async function LearnPage() {
  const [user, localeValue, t, payload] = await Promise.all([
    requirePagePayloadUser(),
    getLocale(),
    getTranslations('learnPage'),
    getPayloadClient(),
  ])

  const { docs: lessons } = await payload.find({
    collection: 'lessons',
    locale: localeSchema.parse(localeValue),
    depth: 0,
    limit: 100,
    sort: 'title',
    overrideAccess: false,
    user,
  })

  return (
    <div className="min-h-full bg-muted/50">
      <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-8 sm:py-14">
        <p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">
          {t('eyebrow')}
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">{t('title')}</h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">{t('description')}</p>
        {lessons.length === 0 ? (
          <p className="mt-8 text-muted-foreground">{t('empty')}</p>
        ) : (
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {lessons.map((lesson) => (
              <Link
                key={lesson.id}
                href={`/lessons/${lesson.slug || lesson.id}`}
                className="group flex flex-col rounded-2xl border bg-card p-6 text-card-foreground shadow-sm transition hover:border-emerald-600 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
              >
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <BookOpen aria-hidden className="size-4" />
                  <span>{lesson.unit}</span>
                </div>
                <h2 className="mt-3 text-xl font-semibold">{lesson.title}</h2>
                <div className="mt-5 flex items-center justify-between gap-4 text-sm">
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    <Clock aria-hidden className="size-4" />
                    {t('minutes', { count: lesson.minutes })}
                  </span>
                  <span className="flex items-center gap-2 font-semibold text-emerald-700">
                    {t('open')} <ArrowRight aria-hidden className="size-4" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
