/**
 * Lesson content model. Lessons are not stored in Payload yet, so content is
 * written in code with both locales; move it to a localized collection when
 * the lesson studio exists.
 */
import type { Locale } from '@/i18n/config'

export type Localized = Record<Locale, string>

export type IconName = 'calendar' | 'phone' | 'lock' | 'users' | 'shield' | 'zap'
export type Accent = 'blue' | 'amber' | 'violet' | 'green'

export interface Choice {
  id: string
  label: Localized
}

export interface ChoiceQuestion {
  kind: 'choice'
  id: string
  prompt: Localized
  options: Choice[]
  correct: string
  explanation: Localized
  /** Learn step topic to review after a recap miss. */
  review?: string
}

export interface TrueFalseQuestion {
  kind: 'trueFalse'
  id: string
  statement: Localized
  correct: boolean
  explanation: Localized
  review?: string
}

export interface MatchQuestion {
  kind: 'match'
  id: string
  prompt: Localized
  left: Choice[]
  right: Choice[]
  /** Left id -> right id. */
  pairs: Record<string, string>
  explanation: Localized
}

/** Put every item into one of the buckets. */
export interface SortQuestion {
  kind: 'sort'
  id: string
  prompt: Localized
  hint: Localized
  items: Choice[]
  buckets: Choice[]
  /** Item id -> bucket id. */
  placement: Record<string, string>
  explanation: Localized
}

export type Question = ChoiceQuestion | TrueFalseQuestion | MatchQuestion | SortQuestion

export interface LimitRow {
  range: Localized
  who: Localized
  note: Localized
  highlight?: boolean
}

/** A titled block with a coloured icon (or short text such as "14"). */
export interface InfoItem {
  mark: { icon: IconName } | { text: string }
  accent: Accent
  title: Localized
  body: Localized
}

export interface InfoColumn {
  icon: IconName
  accent: Accent
  title: Localized
  items: { title: Localized; body: Localized }[]
}

/** Text fields of learn and overview steps may use **bold**. */
export type LessonStep =
  | {
      kind: 'overview'
      title: Localized
      intro: Localized
      required?: boolean
      phases: { icon: IconName; accent: Accent; eyebrow: Localized; title: Localized }[]
      source: { name: Localized; meta: Localized; href: string }
    }
  | {
      kind: 'watch'
      title: Localized
      description: Localized
      /** Paths under public/. */
      video: { src: string; poster: string }
    }
  | {
      kind: 'learn'
      /** Recap questions point back here with `review`. */
      topic: string
      title: Localized
      intro?: Localized
      limits?: LimitRow[]
      checklist?: Localized[]
      cards?: InfoItem[]
      list?: InfoItem[]
      columns?: InfoColumn[]
      tip?: Localized
      callout?: Localized
      /** Shown in the footer; sample content is labelled when missing. */
      source?: Localized
    }
  | { kind: 'question'; question: ChoiceQuestion | MatchQuestion | SortQuestion }
  | { kind: 'recap'; questions: (ChoiceQuestion | TrueFalseQuestion)[] }
  | { kind: 'result' }

export interface Lesson {
  title: Localized
  unit: Localized
  /** Rough length, shown on the overview step. */
  minutes?: number
  xpPerCorrect: number
  xpForCompletion: number
  /** Practice questions offer a Skip button. */
  skippable: boolean
  /** The result screen counts as a step in the progress label. */
  resultInProgress: boolean
  steps: LessonStep[]
  /** Added to the timeline when the lesson is passed. */
  unlocked: { title: Localized; dueInDays: number }[]
}
