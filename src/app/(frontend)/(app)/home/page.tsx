import type { Metadata } from 'next'
import Link from 'next/link'
import { getLocale, getTranslations } from 'next-intl/server'
import { BookOpen } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { HolidayMission } from '@/features/home/holiday-mission'
import { getLesson } from '@/features/lesson/queries'
import { localeSchema } from '@/i18n/config'
import { requirePagePayloadUser } from '@/server/auth/page'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('appHome')
  return { title: t('title') }
}

/** Signed-in home page: the next mission and its supporting article. */
export default async function AppHomePage() {
  const [user, locale, t] = await Promise.all([
    requirePagePayloadUser(),
    getLocale(),
    getTranslations('appHome'),
  ])
  const lesson = await getLesson('company-holiday', localeSchema.parse(locale), user)

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t('title')}</h1>

      {lesson ? (
        <HolidayMission userId={String(user.id)} lesson={lesson} />
      ) : (
        <p role="status" className="rounded-xl border border-dashed bg-muted p-4 text-sm">
          {t('lessonMissing')}
        </p>
      )}

      <Button
        asChild
        variant="outline"
        className="h-auto min-h-10 justify-start py-2 text-left whitespace-normal"
      >
        <Link href="/knowledge-base/prepare-for-a-team-shutdown">
          <BookOpen aria-hidden />
          {t('shutdownArticle')}
        </Link>
      </Button>
    </div>
  )
}
