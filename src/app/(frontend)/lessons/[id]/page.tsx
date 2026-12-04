import { notFound } from 'next/navigation'
import { getLocale } from 'next-intl/server'

import { LessonPlayer } from '@/features/lesson/lesson-player'
import { getLesson } from '@/features/lesson/queries'
import { localeSchema } from '@/i18n/config'
import { requirePagePayloadUser } from '@/server/auth/page'

/** Runs any lesson; `id` is its slug or numeric id. */
export default async function LessonPage({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, user, locale] = await Promise.all([params, requirePagePayloadUser(), getLocale()])
  const lesson = await getLesson(id, localeSchema.parse(locale), user)
  if (!lesson) notFound()

  // Keyed by lesson only: a language switch keeps the progress.
  return (
    <LessonPlayer
      key={lesson.id}
      lesson={lesson}
      userId={String(user.id)}
      trackHolidayJourney={id === 'company-holiday'}
    />
  )
}
