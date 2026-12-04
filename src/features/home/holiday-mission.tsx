'use client'

import { useState, useSyncExternalStore } from 'react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { ArrowRight, CheckCircle2, HardDrive } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useHolidayJourney } from '@/features/journey/use-holiday-journey'
import type { Lesson } from '@/features/lesson/types'

import { hasPartialProgress } from './partial-progress'

const subscribeNever = () => () => {}

/** The holiday lesson and its follow-up action, with the learner's actual state. */
export function HolidayMission({ userId, lesson }: { userId: string; lesson: Lesson }) {
  const t = useTranslations('appHome')
  const tCommon = useTranslations('common')
  const { state, storage, error, acceptAction, completeAction } = useHolidayJourney({
    userId,
    lessonId: lesson.id,
    lessonVersion: lesson.version,
  })
  // Partial lesson steps live in localStorage, so they are unknown on the server.
  const canResume = useSyncExternalStore(
    subscribeNever,
    () => hasPartialProgress(userId, lesson),
    () => false,
  )
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)

  async function run(update: () => Promise<void>) {
    setPending(true)
    setFailed(false)
    try {
      await update()
    } catch {
      setFailed(true)
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <Card className="gap-4">
        <CardHeader className="gap-2">
          <p className="text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">
            {t('nextMission')}
          </p>
          <h2 className="text-2xl font-semibold tracking-tight text-balance">{lesson.title}</h2>
          <p className="text-sm text-muted-foreground">
            {lesson.unit} · {t('minutes', { minutes: lesson.minutes })}
          </p>
        </CardHeader>
        <CardContent className="flex flex-col items-start gap-4">
          <div role="status">
            {state ? (
              <Badge variant="secondary">{t(`lessonState.${state.lesson}`)}</Badge>
            ) : error ? null : (
              <>
                <span className="sr-only">{tCommon('loading')}</span>
                <Skeleton className="h-5 w-28" />
              </>
            )}
          </div>
          <Button asChild size="lg" className="w-full sm:w-auto">
            <Link href="/lessons/company-holiday">
              {canResume ? t('resumeLesson') : t('openLesson')}
              <ArrowRight aria-hidden />
            </Link>
          </Button>
          {canResume ? <p className="text-xs text-muted-foreground">{t('resumeHint')}</p> : null}
        </CardContent>
      </Card>

      {error || failed ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/40 p-4 text-sm"
        >
          <p>{t(state ? 'updateError' : 'loadError')}</p>
          <Button variant="outline" size="sm" onClick={() => window.location.reload()}>
            {tCommon('retry')}
          </Button>
        </div>
      ) : null}

      {state && state.action !== 'locked' ? (
        <Card className="gap-4">
          <CardHeader className="gap-2">
            <p className="text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">
              {t(`actionState.${state.action}`)}
            </p>
            <h2 className="text-lg font-semibold text-balance">{t('actionTitle')}</h2>
            <p className="text-sm text-muted-foreground">{t('actionNote')}</p>
          </CardHeader>
          <CardContent>
            {state.action === 'done' ? (
              <p role="status" className="flex items-center gap-2 text-sm font-medium">
                <CheckCircle2 aria-hidden className="size-4" />
                {t('actionDone')}
              </p>
            ) : (
              <Button
                className="h-auto min-h-9 w-full whitespace-normal sm:w-auto"
                disabled={pending}
                onClick={() => run(state.action === 'accepted' ? completeAction : acceptAction)}
              >
                {state.action === 'accepted' ? t('markDone') : t('acceptAction')}
              </Button>
            )}
          </CardContent>
        </Card>
      ) : null}

      {storage === 'browser' && state ? (
        <p className="flex items-start gap-2 text-xs text-muted-foreground">
          <HardDrive aria-hidden className="size-4 shrink-0" />
          {t('browserStorage')}
        </p>
      ) : null}
    </div>
  )
}
