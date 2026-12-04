'use client'

import { useState } from 'react'
import { useFormatter, useTranslations } from 'next-intl'
import Link from 'next/link'
import {
  ArrowRight,
  CalendarDays,
  Check,
  CircleCheck,
  CircleX,
  FileText,
  Lightbulb,
  Lock,
  Phone,
  ShieldCheck,
  Star,
  Target,
  Users,
  Zap,
  type LucideIcon,
} from 'lucide-react'

import type { Locale } from '@/i18n/config'
import { cn } from '@/lib/utils'

import type {
  Accent,
  ChoiceQuestion,
  IconName,
  InfoItem,
  Lesson,
  LessonStep,
  Localized,
  MatchQuestion,
  Question,
  SortQuestion,
  TrueFalseQuestion,
} from './types'
import { isCorrect, type Answer, type Recorded } from './logic'

type Tone = 'idle' | 'selected' | 'correct' | 'wrong' | 'muted'

/** Shared option styles: blue when picked, green/red after checking. */
const toneClasses: Record<Tone, string> = {
  idle: 'border-border bg-card hover:border-foreground/30',
  selected:
    'border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-400 dark:bg-blue-950 dark:text-blue-300',
  correct:
    'border-emerald-600 bg-emerald-50 text-emerald-700 dark:border-emerald-400 dark:bg-emerald-950 dark:text-emerald-300',
  wrong:
    'border-red-500 bg-red-50 text-red-700 dark:border-red-400 dark:bg-red-950 dark:text-red-300',
  muted: 'border-border/60 bg-card text-muted-foreground',
}

const icons: Record<IconName, LucideIcon> = {
  calendar: CalendarDays,
  phone: Phone,
  lock: Lock,
  users: Users,
  shield: ShieldCheck,
  zap: Zap,
}

const accentClasses: Record<Accent, string> = {
  blue: 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300',
  amber: 'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300',
  violet: 'bg-violet-50 text-violet-700 dark:bg-violet-950 dark:text-violet-300',
  green: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
}

/** Coloured square with an icon or short text such as "14". */
function Mark({
  mark,
  accent,
  size = 'md',
}: {
  mark: InfoItem['mark']
  accent: Accent
  size?: 'sm' | 'md'
}) {
  const Icon = 'icon' in mark ? icons[mark.icon] : null
  return (
    <span
      aria-hidden
      className={cn(
        'flex shrink-0 items-center justify-center rounded-xl font-bold',
        size === 'md' ? 'size-12 text-xl' : 'size-10 text-base',
        accentClasses[accent],
      )}
    >
      {Icon ? <Icon className="size-5" /> : 'text' in mark ? mark.text : null}
    </span>
  )
}

/** Renders text with **bold** parts. */
function Rich({ text }: { text: string }) {
  return text.split(/\*\*(.+?)\*\*/g).map((part, index) =>
    index % 2 === 1 ? (
      <strong key={index} className="font-semibold text-foreground">
        {part}
      </strong>
    ) : (
      part
    ),
  )
}

export function StepBadge({
  children,
  tone = 'green',
}: {
  children: React.ReactNode
  tone?: 'green' | 'blue' | 'amber' | 'red'
}) {
  return (
    <span
      className={cn(
        'inline-flex w-fit rounded-full px-3 py-1 text-xs font-bold tracking-wide uppercase',
        tone === 'green' &&
          'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
        tone === 'blue' && 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300',
        tone === 'amber' && 'bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
        tone === 'red' && 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300',
      )}
    >
      {children}
    </span>
  )
}

export function OverviewView({
  step,
  number,
  locale,
}: {
  step: Extract<LessonStep, { kind: 'overview' }>
  number: number
  locale: Locale
}) {
  const t = useTranslations('lesson')

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap gap-2">
        <StepBadge>{t('stepOverview', { number })}</StepBadge>
        {step.required ? <StepBadge tone="red">{t('requiredByHr')}</StepBadge> : null}
      </div>
      <h1 className="text-3xl font-bold tracking-tight text-balance sm:text-4xl">
        {step.title[locale]}
      </h1>
      <p className="text-lg text-pretty text-muted-foreground">
        <Rich text={step.intro[locale]} />
      </p>
      <ul className="grid gap-3 sm:grid-cols-3">
        {step.phases.map((phase) => (
          <li key={phase.title.en} className="flex flex-col gap-2 rounded-2xl border bg-card p-4">
            <Mark mark={{ icon: phase.icon }} accent={phase.accent} size="sm" />
            <span className="mt-2 text-xs font-bold tracking-wide text-muted-foreground uppercase">
              {phase.eyebrow[locale]}
            </span>
            <span className="text-lg font-semibold">{phase.title[locale]}</span>
          </li>
        ))}
      </ul>
      <div className="flex items-center gap-4 rounded-2xl bg-muted/60 p-4">
        <span
          aria-hidden
          className={cn(
            'flex size-10 shrink-0 items-center justify-center rounded-xl',
            accentClasses.amber,
          )}
        >
          <FileText className="size-5" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-xs font-bold tracking-wide text-muted-foreground uppercase">
            {t('basedOn')}
          </span>
          <span className="font-semibold">{step.source.name[locale]}</span>
          <span className="text-sm text-muted-foreground">{step.source.meta[locale]}</span>
        </span>
        <Link
          href={step.source.href}
          className="shrink-0 font-semibold text-emerald-700 hover:underline dark:text-emerald-300"
        >
          {t('openSource')}
        </Link>
      </div>
    </div>
  )
}

export function WatchView({
  step,
  number,
  locale,
}: {
  step: Extract<LessonStep, { kind: 'watch' }>
  number: number
  locale: Locale
}) {
  const t = useTranslations('lesson')

  return (
    <div className="flex flex-col gap-5">
      <StepBadge>{t('stepWatch', { number })}</StepBadge>
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{step.title[locale]}</h1>
      <video
        controls
        playsInline
        preload="metadata"
        poster={step.video.poster}
        aria-label={step.title[locale]}
        className="aspect-video w-full rounded-2xl bg-sidebar"
      >
        <source src={step.video.src} type="video/mp4" />
      </video>
      <p className="text-pretty text-muted-foreground">{step.description[locale]}</p>
    </div>
  )
}

export function LearnView({
  step,
  badge,
  locale,
}: {
  step: Extract<LessonStep, { kind: 'learn' }>
  badge: React.ReactNode
  locale: Locale
}) {
  return (
    <div className="flex flex-col gap-5">
      {badge}
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{step.title[locale]}</h1>
      {step.intro ? (
        <p className="text-lg text-pretty text-muted-foreground">
          <Rich text={step.intro[locale]} />
        </p>
      ) : null}
      {step.cards?.map((item) => (
        <div key={item.title.en} className="flex gap-4 rounded-2xl border bg-card p-5">
          <Mark mark={item.mark} accent={item.accent} />
          <InfoText item={item} locale={locale} />
        </div>
      ))}
      {step.list ? (
        <ul className="divide-y rounded-2xl border bg-card">
          {step.list.map((item) => (
            <li key={item.title.en} className="flex gap-4 p-5">
              <Mark mark={item.mark} accent={item.accent} size="sm" />
              <InfoText item={item} locale={locale} />
            </li>
          ))}
        </ul>
      ) : null}
      {step.columns ? (
        <div className="grid gap-4 md:grid-cols-2">
          {step.columns.map((column) => (
            <section
              key={column.title.en}
              className="flex flex-col gap-4 rounded-2xl border bg-card p-5"
            >
              <h2 className="flex items-center gap-3 text-xl font-semibold">
                <Mark mark={{ icon: column.icon }} accent={column.accent} size="sm" />
                {column.title[locale]}
              </h2>
              {column.items.map((item) => (
                <div key={item.title.en}>
                  <h3 className="font-semibold">{item.title[locale]}</h3>
                  <p className="text-muted-foreground">
                    <Rich text={item.body[locale]} />
                  </p>
                </div>
              ))}
            </section>
          ))}
        </div>
      ) : null}
      {step.limits ? (
        <ul className="divide-y rounded-2xl border bg-card">
          {step.limits.map((row) => (
            <li key={row.range.en} className="flex items-center gap-4 px-4 py-4 sm:px-5">
              <span
                className={cn(
                  'w-36 shrink-0 rounded-lg px-3 py-1.5 text-sm font-bold sm:w-40',
                  row.highlight
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                    : 'bg-muted',
                )}
              >
                {row.range[locale]}
              </span>
              <ArrowRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
              <span className="flex min-w-0 flex-col">
                <span className="font-semibold">{row.who[locale]}</span>
                <span className="text-sm text-muted-foreground">{row.note[locale]}</span>
              </span>
            </li>
          ))}
        </ul>
      ) : null}
      {step.checklist ? (
        <ul className="flex flex-col divide-y rounded-2xl border bg-card">
          {step.checklist.map((item) => (
            <li key={item.en} className="flex items-start gap-3 px-4 py-3.5 sm:px-5">
              <Check aria-hidden className="mt-0.5 size-5 shrink-0 text-emerald-600" />
              <span>{item[locale]}</span>
            </li>
          ))}
        </ul>
      ) : null}
      {step.tip ? (
        <p className="flex items-start gap-3 rounded-xl bg-amber-50 px-4 py-3.5 font-medium text-amber-800 dark:bg-amber-950 dark:text-amber-300">
          <Lightbulb aria-hidden className="mt-0.5 size-5 shrink-0" />
          {step.tip[locale]}
        </p>
      ) : null}
      {step.callout ? (
        <p className="flex items-start gap-3 rounded-xl bg-emerald-50 px-4 py-3.5 font-medium text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
          <CalendarDays aria-hidden className="mt-0.5 size-5 shrink-0" />
          {step.callout[locale]}
        </p>
      ) : null}
    </div>
  )
}

function InfoText({ item, locale }: { item: InfoItem; locale: Locale }) {
  return (
    <span className="flex min-w-0 flex-col gap-1">
      <span className="text-lg font-semibold">{item.title[locale]}</span>
      <span className="text-muted-foreground">
        <Rich text={item.body[locale]} />
      </span>
    </span>
  )
}

function OptionButton({
  tone,
  disabled,
  onClick,
  children,
  className,
}: {
  tone: Tone
  disabled: boolean
  onClick: () => void
  children: React.ReactNode
  className?: string
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      aria-pressed={tone === 'selected' || tone === 'correct' || tone === 'wrong'}
      onClick={onClick}
      className={cn(
        'flex w-full items-center gap-4 rounded-xl border px-5 py-4 text-left text-lg transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none disabled:cursor-default',
        toneClasses[tone],
        className,
      )}
    >
      {children}
    </button>
  )
}

/** Tone of an option: picked/unpicked before checking, right/wrong after. */
function choiceTone(isPicked: boolean, isAnswer: boolean, checked: boolean): Tone {
  if (!checked) return isPicked ? 'selected' : 'idle'
  if (isAnswer && isPicked) return 'correct'
  if (isPicked) return 'wrong'
  return 'muted'
}

export function ChoiceView({
  question,
  answer,
  checked,
  onSelect,
  locale,
}: {
  question: ChoiceQuestion
  answer: Answer | null
  checked: boolean
  onSelect: (answer: Answer) => void
  locale: Locale
}) {
  const picked = answer?.kind === 'choice' ? answer.optionId : null
  return (
    <div className="flex flex-col gap-3">
      <h1 className="mb-3 text-2xl font-bold tracking-tight text-balance sm:text-3xl">
        {question.prompt[locale]}
      </h1>
      {question.options.map((option, index) => {
        const isPicked = picked === option.id
        const tone = choiceTone(isPicked, option.id === question.correct, checked)
        return (
          <OptionButton
            key={option.id}
            tone={tone}
            disabled={checked}
            onClick={() => onSelect({ kind: 'choice', optionId: option.id })}
          >
            <span
              aria-hidden
              className={cn(
                'flex size-8 shrink-0 items-center justify-center rounded-md border text-sm font-semibold',
                tone === 'idle' && 'border-border',
                tone === 'muted' && 'border-border/60',
                (tone === 'selected' || tone === 'correct' || tone === 'wrong') && 'border-current',
              )}
            >
              {String.fromCharCode(65 + index)}
            </span>
            <span className="flex-1">{option.label[locale]}</span>
            {tone === 'correct' ? <Check aria-hidden className="size-5" /> : null}
          </OptionButton>
        )
      })}
    </div>
  )
}

export function TrueFalseView({
  question,
  answer,
  checked,
  onSelect,
  locale,
}: {
  question: TrueFalseQuestion
  answer: Answer | null
  checked: boolean
  onSelect: (answer: Answer) => void
  locale: Locale
}) {
  const t = useTranslations('lesson')
  const picked = answer?.kind === 'trueFalse' ? answer.value : null
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-2xl font-bold tracking-tight text-balance sm:text-3xl">
        {t('trueFalsePrompt', { statement: question.statement[locale] })}
      </h1>
      <div className="grid grid-cols-2 gap-4">
        {[true, false].map((value) => (
          <OptionButton
            key={String(value)}
            tone={choiceTone(picked === value, value === question.correct, checked)}
            disabled={checked}
            onClick={() => onSelect({ kind: 'trueFalse', value })}
            className="justify-center py-5 text-xl font-semibold"
          >
            {value ? t('true') : t('false')}
          </OptionButton>
        ))}
      </div>
    </div>
  )
}

export function MatchView({
  question,
  answer,
  checked,
  onSelect,
  locale,
}: {
  question: MatchQuestion
  answer: Answer | null
  checked: boolean
  onSelect: (answer: Answer) => void
  locale: Locale
}) {
  const t = useTranslations('lesson')
  const [active, setActive] = useState<string | null>(null)
  const pairs = answer?.kind === 'match' ? answer.pairs : {}
  const rightToLeft = new Map(Object.entries(pairs).map(([left, right]) => [right, left]))
  // Pair numbers make it visible which items belong together.
  const pairNumber = (leftId: string) => question.left.findIndex((item) => item.id === leftId) + 1

  function pickLeft(id: string) {
    if (pairs[id]) {
      // Tapping a paired request undoes the pair.
      const rest = { ...pairs }
      delete rest[id]
      onSelect({ kind: 'match', pairs: rest })
    }
    setActive(active === id ? null : id)
  }

  function pickRight(id: string) {
    const paired = rightToLeft.get(id)
    if (!active) {
      if (paired) {
        const rest = { ...pairs }
        delete rest[paired]
        onSelect({ kind: 'match', pairs: rest })
      }
      return
    }
    const rest = { ...pairs }
    if (paired) delete rest[paired]
    onSelect({ kind: 'match', pairs: { ...rest, [active]: id } })
    setActive(null)
  }

  function tone(paired: boolean, isActive: boolean, correct: boolean | null): Tone {
    if (checked && correct !== null) return correct ? 'correct' : 'wrong'
    if (isActive) return 'selected'
    return paired ? 'muted' : 'idle'
  }

  const cell = 'justify-center py-5 text-base font-semibold sm:text-lg'
  const pairedCell = 'bg-muted text-muted-foreground border-transparent'

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-2xl font-bold tracking-tight text-balance sm:text-3xl">
        {question.prompt[locale]}
      </h1>
      <div className="grid grid-cols-2 gap-x-5 gap-y-3">
        <div className="flex flex-col gap-3">
          {question.left.map((item) => {
            const right = pairs[item.id]
            const correct = right ? right === question.pairs[item.id] : null
            const itemTone = tone(Boolean(right), active === item.id, correct)
            return (
              <OptionButton
                key={item.id}
                tone={itemTone}
                disabled={checked}
                onClick={() => pickLeft(item.id)}
                className={cn(cell, itemTone === 'muted' && pairedCell)}
              >
                {right ? <PairNumber value={pairNumber(item.id)} /> : null}
                {item.label[locale]}
              </OptionButton>
            )
          })}
        </div>
        <div className="flex flex-col gap-3">
          {question.right.map((item) => {
            const left = rightToLeft.get(item.id)
            const correct = left ? question.pairs[left] === item.id : null
            const itemTone = tone(Boolean(left), false, correct)
            return (
              <OptionButton
                key={item.id}
                tone={itemTone}
                disabled={checked}
                onClick={() => pickRight(item.id)}
                className={cn(cell, itemTone === 'muted' && pairedCell)}
              >
                {left ? <PairNumber value={pairNumber(left)} /> : null}
                {item.label[locale]}
              </OptionButton>
            )
          })}
        </div>
      </div>
      <p className="text-sm text-muted-foreground">{t('matchHint')}</p>
    </div>
  )
}

export function SortView({
  question,
  answer,
  checked,
  onSelect,
  locale,
}: {
  question: SortQuestion
  answer: Answer | null
  checked: boolean
  onSelect: (answer: Answer) => void
  locale: Locale
}) {
  const t = useTranslations('lesson')
  const [active, setActive] = useState<string | null>(null)
  const placement = answer?.kind === 'sort' ? answer.placement : {}
  const unsorted = question.items.filter((item) => !placement[item.id])
  const chip = 'w-auto rounded-xl px-4 py-2.5 text-base font-semibold sm:text-base'

  function place(bucketId: string) {
    if (!active || checked) return
    onSelect({ kind: 'sort', placement: { ...placement, [active]: bucketId } })
    setActive(null)
  }

  function unplace(itemId: string) {
    const rest = { ...placement }
    delete rest[itemId]
    onSelect({ kind: 'sort', placement: rest })
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3">
        <h1 className="text-2xl font-bold tracking-tight text-balance sm:text-3xl">
          {question.prompt[locale]}
        </h1>
        <p className="text-muted-foreground">{question.hint[locale]}</p>
      </div>
      {unsorted.length > 0 ? (
        <div className="flex flex-wrap gap-2.5">
          {unsorted.map((item) => (
            <OptionButton
              key={item.id}
              tone={active === item.id ? 'selected' : 'idle'}
              disabled={checked}
              onClick={() => setActive(active === item.id ? null : item.id)}
              className={chip}
            >
              {item.label[locale]}
            </OptionButton>
          ))}
        </div>
      ) : null}
      <div className="grid gap-4 md:grid-cols-3">
        {question.buckets.map((bucket) => {
          const placed = question.items.filter((item) => placement[item.id] === bucket.id)
          return (
            <section
              key={bucket.id}
              aria-label={bucket.label[locale]}
              className={cn(
                'flex min-h-36 flex-col gap-2.5 rounded-2xl border border-dashed bg-muted/50 p-3 md:min-h-64',
                active ? 'border-blue-500' : 'border-border',
              )}
            >
              <button
                type="button"
                disabled={checked}
                onClick={() => place(bucket.id)}
                className="rounded-xl bg-sidebar px-4 py-3 font-semibold text-sidebar-foreground transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none enabled:hover:bg-sidebar/90 disabled:cursor-default"
              >
                {bucket.label[locale]}
              </button>
              {placed.map((item) => (
                <OptionButton
                  key={item.id}
                  tone={
                    checked
                      ? question.placement[item.id] === bucket.id
                        ? 'correct'
                        : 'wrong'
                      : 'idle'
                  }
                  disabled={checked}
                  onClick={() => unplace(item.id)}
                  className="px-4 py-2.5 text-sm font-medium sm:text-base"
                >
                  {item.label[locale]}
                </OptionButton>
              ))}
              {/* The empty area also takes the selected task. */}
              {active && !checked ? (
                <button
                  type="button"
                  onClick={() => place(bucket.id)}
                  className="min-h-12 flex-1 rounded-xl text-sm text-muted-foreground hover:bg-blue-50 dark:hover:bg-blue-950"
                >
                  {t('sortHere')}
                </button>
              ) : null}
            </section>
          )
        })}
      </div>
    </div>
  )
}

function PairNumber({ value }: { value: number }) {
  return (
    <span
      aria-hidden
      className="flex size-6 shrink-0 items-center justify-center rounded-full bg-current/10 text-xs font-bold"
    >
      {value}
    </span>
  )
}

export function RecapHeader({ index, total }: { index: number; total: number }) {
  const t = useTranslations('lesson.recap')
  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-sidebar p-6 text-sidebar-foreground">
      <p className="flex flex-wrap items-center gap-3 text-sm">
        <span className="rounded-full bg-sidebar-primary px-3 py-1 text-xs font-bold text-sidebar-primary-foreground uppercase">
          {t('badge')}
        </span>
        <span className="text-sidebar-foreground/70">
          {t('question', { number: index + 1, total })}
        </span>
      </p>
      <p className="text-xl font-semibold">{t('goal', { total })}</p>
      <div className="flex gap-2" aria-hidden>
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            className={cn(
              'h-1.5 flex-1 rounded-full',
              i < index && 'bg-sidebar-primary',
              i === index && 'bg-white',
              i > index && 'bg-sidebar-accent',
            )}
          />
        ))}
      </div>
    </div>
  )
}

export function QuestionView(props: {
  question: Question
  answer: Answer | null
  checked: boolean
  onSelect: (answer: Answer) => void
  locale: Locale
}) {
  const { question, ...rest } = props
  if (question.kind === 'choice') return <ChoiceView question={question} {...rest} />
  if (question.kind === 'trueFalse') return <TrueFalseView question={question} {...rest} />
  if (question.kind === 'sort') return <SortView question={question} {...rest} />
  return <MatchView question={question} {...rest} />
}

export function ResultView({
  title,
  unit,
  unlocked,
  xp,
  streakDays,
  recapTotal,
  locale,
}: {
  title: Localized
  unit: Localized
  unlocked: Lesson['unlocked']
  xp: number
  streakDays: number
  recapTotal: number
  locale: Locale
}) {
  const t = useTranslations('lesson.result')
  const format = useFormatter()
  const dueDate = (days: number) => {
    const date = new Date()
    date.setDate(date.getDate() + days)
    return format.dateTime(date, { weekday: 'short', day: 'numeric', month: 'short' })
  }

  const tiles = [
    {
      icon: Star,
      value: t('xp', { xp }),
      label: t('xpLabel'),
      className: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
    },
    {
      icon: Zap,
      value: t('streak', { days: streakDays }),
      label: t('streakLabel'),
      className: 'bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
    },
    {
      icon: Target,
      value: t('recap', { correct: recapTotal, total: recapTotal }),
      label: t('recapLabel'),
      className: 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300',
    },
  ]

  return (
    <div className="flex flex-col items-center gap-6 text-center">
      <span className="flex size-36 items-center justify-center rounded-full bg-emerald-50 dark:bg-emerald-950">
        <span className="flex size-26 items-center justify-center rounded-full bg-sidebar-primary text-sidebar-primary-foreground">
          <Check aria-hidden className="size-12" strokeWidth={3} />
        </span>
      </span>
      <div>
        <h1 className="text-4xl font-bold tracking-tight">{t('title')}</h1>
        <p className="mt-3 text-muted-foreground">
          {title[locale]} · {unit[locale]}
        </p>
      </div>
      <ul className="grid w-full grid-cols-3 gap-3 sm:gap-4">
        {tiles.map(({ icon: Icon, value, label, className }) => (
          <li
            key={label}
            className={cn('flex flex-col items-center gap-1 rounded-2xl px-2 py-5', className)}
          >
            <Icon aria-hidden className="size-6" />
            <span className="mt-1 text-xl font-bold sm:text-2xl">{value}</span>
            <span className="text-xs text-foreground/70 sm:text-sm">{label}</span>
          </li>
        ))}
      </ul>
      {unlocked.length > 0 ? (
        <div className="flex w-full flex-col gap-3 rounded-2xl border bg-card p-4 text-left">
          <span className="text-xs font-bold tracking-wide text-muted-foreground uppercase">
            {t('unlocked')}
          </span>
          <ul className="flex flex-col gap-3">
            {unlocked.map((item) => (
              <li key={item.title.en} className="flex items-center gap-4">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                  <CalendarDays aria-hidden className="size-5" />
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className="font-semibold">{item.title[locale]}</span>
                  <span className="text-sm text-muted-foreground">
                    {t('due', { date: dueDate(item.dueInDays) })}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  )
}

function answerLabel(
  question: Question,
  answer: Answer,
  locale: Locale,
  tf: (value: boolean) => string,
): string {
  if (question.kind === 'choice' && answer.kind === 'choice') {
    return question.options.find((option) => option.id === answer.optionId)?.label[locale] ?? ''
  }
  if (question.kind === 'trueFalse' && answer.kind === 'trueFalse') return tf(answer.value)
  if (question.kind === 'match' && answer.kind === 'match') {
    return question.left
      .map((item) => {
        const right = question.right.find((option) => option.id === answer.pairs[item.id])
        return `${item.label[locale]} → ${right?.label[locale] ?? '—'}`
      })
      .join('; ')
  }
  if (question.kind === 'sort' && answer.kind === 'sort') {
    return question.items
      .map((item) => {
        const bucket = question.buckets.find((option) => option.id === answer.placement[item.id])
        return `${item.label[locale]} → ${bucket?.label[locale] ?? '—'}`
      })
      .join('; ')
  }
  return ''
}

function correctAnswer(question: Question): Answer {
  if (question.kind === 'choice') return { kind: 'choice', optionId: question.correct }
  if (question.kind === 'trueFalse') return { kind: 'trueFalse', value: question.correct }
  if (question.kind === 'sort') return { kind: 'sort', placement: question.placement }
  return { kind: 'match', pairs: question.pairs }
}

export function AnswersView({
  questions,
  answers,
  locale,
}: {
  questions: Question[]
  answers: Record<string, Recorded>
  locale: Locale
}) {
  const t = useTranslations('lesson')
  const tf = (value: boolean) => (value ? t('true') : t('false'))

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-3xl font-bold tracking-tight">{t('answers.title')}</h1>
      <ol className="flex flex-col gap-3">
        {questions.map((question) => {
          const answer = answers[question.id]
          const right = answer !== undefined && answer !== 'skipped' && isCorrect(question, answer)
          const prompt =
            question.kind === 'trueFalse'
              ? t('trueFalsePrompt', { statement: question.statement[locale] })
              : question.prompt[locale]
          return (
            <li key={question.id} className="flex gap-3 rounded-2xl border bg-card p-4">
              {right ? (
                <CircleCheck aria-hidden className="size-5 shrink-0 text-emerald-600" />
              ) : (
                <CircleX aria-hidden className="size-5 shrink-0 text-red-600" />
              )}
              <div className="flex min-w-0 flex-col gap-1 text-sm">
                <p className="font-semibold">{prompt}</p>
                <p className="text-muted-foreground">
                  {t('answers.yours')}:{' '}
                  {answer === undefined || answer === 'skipped'
                    ? t('answers.skipped')
                    : answerLabel(question, answer, locale, tf)}
                </p>
                {!right ? (
                  <p className="text-emerald-700 dark:text-emerald-300">
                    {t('answers.correct')}:{' '}
                    {answerLabel(question, correctAnswer(question), locale, tf)}
                  </p>
                ) : null}
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
