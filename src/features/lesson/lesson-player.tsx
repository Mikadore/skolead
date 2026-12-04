'use client'

import { useCallback, useEffect, useReducer, useRef, useState, useSyncExternalStore } from 'react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { Check, Info, X } from 'lucide-react'

import { LanguageSwitcher } from '@/components/locale/language-switcher'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useHolidayJourney } from '@/features/journey/use-holiday-journey'

import type { Lesson, Question } from './types'
import { currentQuestion, earnedXp, isComplete, isCorrect, lessonReducer } from './logic'
import { clearProgress, loadProgress, saveProgress } from './progress'
import {
  AnswersView,
  LearnView,
  OverviewView,
  QuestionView,
  RecapHeader,
  ResultView,
  StepBadge,
  WatchView,
} from './lesson-views'

/** Placeholder until streaks are tracked. */
const PLACEHOLDER_STREAK_DAYS = 13
const EXIT_HREF = '/home'

const primaryButton =
  'h-12 rounded-xl bg-sidebar-primary px-8 text-base font-bold text-sidebar-primary-foreground hover:bg-sidebar-primary/85 disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100'
const secondaryButton = 'h-12 rounded-xl px-8 text-base font-semibold text-muted-foreground'

const subscribeNever = () => () => {}

interface LessonPlayerProps {
  lesson: Lesson
  /** Saved progress is kept per user in this browser. */
  userId: string
  /** Connect this lesson to the company holiday journey. */
  trackHolidayJourney?: boolean
}

/**
 * Plays a lesson: overview, video and reading steps, practice questions with
 * feedback, a final recap that must be answered fully correctly (a miss shows a
 * quick review, then the recap restarts) and a result screen. Everything runs
 * in the browser; progress is saved in localStorage.
 */
export function LessonPlayer(props: LessonPlayerProps) {
  // Saved progress only exists in the browser, so render after hydration.
  const inBrowser = useSyncExternalStore(
    subscribeNever,
    () => true,
    () => false,
  )
  const [run, setRun] = useState(0)
  if (!inBrowser) return <div className="min-h-dvh bg-card" />

  return (
    <LessonRun
      key={run}
      {...props}
      onRestart={() => {
        clearProgress(props.userId, props.lesson)
        setRun(run + 1)
      }}
    />
  )
}

function LessonRun({
  lesson,
  userId,
  trackHolidayJourney = false,
  onRestart,
}: LessonPlayerProps & { onRestart: () => void }) {
  const t = useTranslations('lesson')
  const tCommon = useTranslations('common')
  const [state, dispatch] = useReducer(lessonReducer(lesson), null, () =>
    loadProgress(userId, lesson),
  )
  const [showAnswers, setShowAnswers] = useState(false)
  const finished = lesson.steps[state.step]?.kind === 'result'
  const [restoredInProgress] = useState(() => state.step > 0 && !finished)
  const [journeySaveFailed, setJourneySaveFailed] = useState(false)
  const [retryKind, setRetryKind] = useState<'started' | 'completed' | null>(null)
  const reportedCompletion = useRef<string | null>(null)
  const journey = useHolidayJourney({
    userId,
    lessonId: lesson.id,
    lessonVersion: lesson.version,
  })
  const { markStarted, markCompleted } = journey

  useEffect(() => saveProgress(userId, lesson, state), [userId, lesson, state])

  const runJourneyWrite = useCallback(
    async (update: () => Promise<void>, kind: 'started' | 'completed') => {
      try {
        await update()
        setJourneySaveFailed(false)
        setRetryKind(null)
        return true
      } catch {
        setJourneySaveFailed(true)
        setRetryKind(kind)
        return false
      }
    },
    [],
  )
  const recordCompletion = useCallback(
    () =>
      markCompleted({
        lessonId: lesson.id,
        completedAt: new Date().toISOString(),
        xp: earnedXp(lesson, state.answers),
        recapAttempts: state.recapAttempts,
      }),
    [lesson, markCompleted, state.answers, state.recapAttempts],
  )

  // A resumed in-progress lesson should be reflected on the home dashboard too.
  useEffect(() => {
    if (!trackHolidayJourney || !restoredInProgress) return
    const timer = window.setTimeout(() => {
      void runJourneyWrite(markStarted, 'started')
    }, 0)
    return () => window.clearTimeout(timer)
  }, [markStarted, restoredInProgress, runJourneyWrite, trackHolidayJourney])

  const completionKey = `${lesson.id}:${lesson.version}:${state.recapAttempts}:${earnedXp(lesson, state.answers)}`
  useEffect(() => {
    if (!trackHolidayJourney || !finished || reportedCompletion.current === completionKey) return
    reportedCompletion.current = completionKey
    void runJourneyWrite(recordCompletion, 'completed').then((saved) => {
      if (!saved) reportedCompletion.current = null
    })
  }, [completionKey, finished, recordCompletion, runJourneyWrite, trackHolidayJourney])

  function retryJourneyWrite() {
    if (retryKind === 'started') void runJourneyWrite(markStarted, 'started')
    if (retryKind === 'completed') void runJourneyWrite(recordCompletion, 'completed')
  }

  const step = lesson.steps[state.step]
  const question = currentQuestion(lesson, state)
  const total = lesson.steps.length - 1
  const position = Math.min(state.step + 1, total)
  const practice = lesson.steps.flatMap((candidate) =>
    candidate.kind === 'question' ? [candidate.question] : [],
  )
  const maxXp = lesson.xpForCompletion + practice.length * lesson.xpPerCorrect
  // Sorting and two-column steps need more room.
  const wide =
    (step?.kind === 'learn' && step.sections.some((section) => section.kind === 'columns')) ||
    question?.kind === 'sort'
  const nextIsRecap = lesson.steps[state.step + 1]?.kind === 'recap'
  const recapStep = lesson.steps.find((candidate) => candidate.kind === 'recap')
  const recapQuestions = recapStep?.kind === 'recap' ? recapStep.questions : []
  const reviewStep = state.review
    ? lesson.steps.find(
        (candidate) => candidate.kind === 'learn' && candidate.topic === state.review,
      )
    : undefined
  const practiceNumber = (id: string) => ({
    number: practice.findIndex((candidate) => candidate.id === id) + 1,
    total: practice.length,
  })
  const allQuestions: Question[] = [...practice, ...recapQuestions]

  const feedback =
    question && state.checked
      ? (() => {
          const answer = state.answers[question.id]
          return {
            correct: answer !== undefined && answer !== 'skipped' && isCorrect(question, answer),
            explanation: question.explanation,
          }
        })()
      : null

  function renderContent() {
    if (!step) return null
    if (step.kind === 'overview') {
      return <OverviewView step={step} number={position} />
    }
    if (step.kind === 'watch') return <WatchView step={step} number={position} />
    if (step.kind === 'learn') {
      return (
        <LearnView
          step={step}
          badge={<StepBadge>{t('stepLearn', { number: position })}</StepBadge>}
        />
      )
    }
    if (step.kind === 'result') {
      return showAnswers ? (
        <AnswersView questions={allQuestions} answers={state.answers} />
      ) : (
        <ResultView
          title={lesson.title}
          unit={lesson.unit}
          unlocked={lesson.unlocked}
          xp={earnedXp(lesson, state.answers)}
          streakDays={PLACEHOLDER_STREAK_DAYS}
          recapTotal={recapQuestions.length}
        />
      )
    }
    if (step.kind === 'recap' && reviewStep?.kind === 'learn') {
      return (
        <LearnView
          step={reviewStep}
          badge={<StepBadge tone="amber">{t('review.badge')}</StepBadge>}
        />
      )
    }
    if (!question) return null

    // After checking, show the recorded answer; before, the current selection.
    const recorded = state.checked ? state.answers[question.id] : state.draft
    const shownAnswer = recorded === undefined || recorded === 'skipped' ? null : recorded
    const view = (
      <QuestionView
        // A fresh view per question resets the match selection.
        key={question.id}
        question={question}
        answer={shownAnswer}
        checked={state.checked}
        onSelect={(answer) => dispatch({ type: 'select', answer })}
      />
    )

    if (step.kind === 'recap') {
      return (
        <div className="flex flex-col gap-6">
          <RecapHeader index={state.recapIndex} total={step.questions.length} />
          {view}
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Info aria-hidden className="size-4 shrink-0" />
            {t('recap.missHint')}
          </p>
        </div>
      )
    }

    const { number, total: count } = practiceNumber(question.id)
    return (
      <div className="flex flex-col gap-5">
        <StepBadge tone="blue">
          {question.kind === 'match'
            ? t('questionMatch', { number, total: count })
            : question.kind === 'sort'
              ? t('questionSort', { number, total: count })
              : t('question', { number, total: count })}
        </StepBadge>
        {view}
      </div>
    )
  }

  function renderFooter() {
    if (feedback) {
      return (
        <div
          role="status"
          className={cn(
            'flex flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-10',
            feedback.correct
              ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200'
              : 'bg-red-50 text-red-800 dark:bg-red-950 dark:text-red-200',
          )}
        >
          <div className="flex min-w-0 items-center gap-4">
            <span
              aria-hidden
              className={cn(
                'flex size-14 shrink-0 items-center justify-center rounded-full text-white',
                feedback.correct ? 'bg-emerald-700' : 'bg-red-600',
              )}
            >
              {feedback.correct ? <Check className="size-7" /> : <X className="size-7" />}
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="text-xl font-bold">
                {feedback.correct ? t('correct') : t('incorrect')}
              </span>
              <span className="text-sm">{feedback.explanation}</span>
            </span>
          </div>
          <Button
            autoFocus
            onClick={() => dispatch({ type: 'continue' })}
            className={cn(
              'h-12 rounded-xl px-9 text-base font-bold text-white',
              feedback.correct
                ? 'bg-emerald-800 hover:bg-emerald-900'
                : 'bg-red-700 hover:bg-red-800',
            )}
          >
            {t('continue')}
          </Button>
        </div>
      )
    }

    let left: React.ReactNode = null
    let right: React.ReactNode = null
    const proceed = (
      <Button className={primaryButton} onClick={() => dispatch({ type: 'continue' })}>
        {t('continue')}
      </Button>
    )

    const sourceNote = (source: string | undefined) =>
      source ? (
        <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">{source}</p>
      ) : (
        <p className="text-sm text-muted-foreground">{lesson.disclaimer}</p>
      )

    if (step?.kind === 'overview') {
      left = (
        <p className="text-sm text-muted-foreground">
          {t('overviewMeta', { minutes: lesson.minutes, xp: maxXp })}
        </p>
      )
      right = (
        <Button
          className={primaryButton}
          onClick={() => {
            if (trackHolidayJourney) void runJourneyWrite(markStarted, 'started')
            dispatch({ type: 'continue' })
          }}
        >
          {t('start')}
        </Button>
      )
    } else if (step?.kind === 'watch') {
      left = (
        <Button
          variant="outline"
          className={secondaryButton}
          onClick={() => dispatch({ type: 'continue' })}
        >
          {t('skipVideo')}
        </Button>
      )
      right = proceed
    } else if (step?.kind === 'learn') {
      left = sourceNote(step.source)
      right = proceed
    } else if (step?.kind === 'recap' && state.review) {
      left = sourceNote(reviewStep?.kind === 'learn' ? reviewStep.source : undefined)
      right = (
        <Button className={primaryButton} onClick={() => dispatch({ type: 'retake' })}>
          {t('review.retake')}
        </Button>
      )
    } else if (question) {
      if (step?.kind === 'recap') {
        left = <p className="text-sm text-muted-foreground">{t('recap.noSkipping')}</p>
      } else if (lesson.skippable) {
        left = (
          <Button
            variant="outline"
            className={secondaryButton}
            onClick={() => dispatch({ type: 'skip' })}
          >
            {t('skip')}
          </Button>
        )
      } else if (question.kind === 'sort') {
        const placement = state.draft?.kind === 'sort' ? state.draft.placement : {}
        left = (
          <p className="text-sm text-muted-foreground">
            {t('sortedCount', {
              sorted: question.items.filter((item) => placement[item.id]).length,
              total: question.items.length,
            })}
          </p>
        )
      } else if (question.kind === 'choice') {
        left = <p className="text-sm text-muted-foreground">{t('pickOne')}</p>
      }
      right = (
        <Button
          className={primaryButton}
          disabled={!isComplete(question, state.draft)}
          onClick={() => dispatch({ type: 'check' })}
        >
          {step?.kind === 'question' && nextIsRecap ? t('checkToRecap') : t('check')}
        </Button>
      )
    } else if (step?.kind === 'result') {
      left = (
        <Button
          variant="outline"
          className={secondaryButton}
          onClick={() => setShowAnswers(!showAnswers)}
        >
          {showAnswers ? t('answers.back') : t('reviewAnswers')}
        </Button>
      )
      right = (
        <div className="flex gap-3">
          <Button variant="outline" className={secondaryButton} onClick={onRestart}>
            {t('restart')}
          </Button>
          <Button asChild className={primaryButton}>
            <Link href={EXIT_HREF}>{t('backToPath')}</Link>
          </Button>
        </div>
      )
    }

    return (
      <div className="flex flex-wrap items-center justify-between gap-4 border-t px-5 py-5 sm:px-10">
        {left ?? <span />}
        {right}
      </div>
    )
  }

  return (
    <div className="flex min-h-dvh flex-col bg-card">
      <header className="flex items-center gap-4 px-5 pt-6 sm:gap-6 sm:px-10 sm:pt-8">
        <Button asChild variant="ghost" size="icon" className="shrink-0 text-muted-foreground">
          <Link href={EXIT_HREF} aria-label={t('close')}>
            <X aria-hidden className="size-6" />
          </Link>
        </Button>
        <div
          role="progressbar"
          aria-label={t('progressLabel')}
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={position}
          className="h-3 flex-1 overflow-hidden rounded-full bg-muted"
        >
          <div
            className="h-full rounded-full bg-emerald-700 transition-[width] duration-500 motion-reduce:transition-none"
            style={{ width: `${(position / total) * 100}%` }}
          />
        </div>
        <span className="hidden shrink-0 text-sm font-semibold text-muted-foreground sm:inline">
          {t('progress', { title: lesson.title, current: position, total })}
        </span>
        <LanguageSwitcher />
      </header>

      {trackHolidayJourney && journeySaveFailed ? (
        <div
          role="alert"
          className="mx-5 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/40 p-4 text-sm sm:mx-10"
        >
          <p>{t('journeySaveError')}</p>
          <Button variant="outline" size="sm" onClick={retryJourneyWrite}>
            {tCommon('retry')}
          </Button>
        </div>
      ) : null}

      <main className="flex flex-1 items-center justify-center px-5 py-10">
        <div className={cn('w-full', wide ? 'max-w-5xl' : 'max-w-3xl')}>{renderContent()}</div>
      </main>

      <footer className="sticky bottom-0 bg-card">{renderFooter()}</footer>
    </div>
  )
}
