/**
 * What the lesson player runs: one lesson in one language. Built from the
 * Payload document by `toLesson` (model.ts). Ids are Payload row ids, so they
 * are the same in every language and progress survives a language switch.
 */
import type { LessonAccent, LessonIcon } from '@/schemas/lesson'

export type IconName = LessonIcon
export type Accent = LessonAccent
export interface Choice {
  id: string
  label: string
}

export interface ChoiceQuestion {
  kind: 'choice'
  id: string
  prompt: string
  options: Choice[]
  correct: string
  explanation: string
  /** Learn step topic to review after a recap miss. */
  review?: string
}

export interface TrueFalseQuestion {
  kind: 'trueFalse'
  id: string
  statement: string
  correct: boolean
  explanation: string
  review?: string
}

export interface MatchQuestion {
  kind: 'match'
  id: string
  prompt: string
  left: Choice[]
  right: Choice[]
  /** Left id -> right id. */
  pairs: Record<string, string>
  explanation: string
}

/** Put every item into one of the buckets. */
export interface SortQuestion {
  kind: 'sort'
  id: string
  prompt: string
  hint: string
  items: Choice[]
  buckets: Choice[]
  /** Item id -> bucket id. */
  placement: Record<string, string>
  explanation: string
}

export type Question = ChoiceQuestion | TrueFalseQuestion | MatchQuestion | SortQuestion

export interface LimitRow {
  range: string
  who: string
  note: string
  highlight?: boolean
}

/** A titled block with a coloured icon (or short text such as "14"). */
export interface InfoItem {
  mark: { icon: IconName } | { text: string }
  accent: Accent
  title: string
  body: string
}

export interface InfoColumn {
  icon: IconName
  accent: Accent
  title: string
  items: { title: string; body: string }[]
}

/** A block on a reading step. */
export type Section =
  | { kind: 'cards'; layout: 'cards' | 'list'; items: InfoItem[] }
  | { kind: 'columns'; columns: InfoColumn[] }
  | { kind: 'table'; rows: LimitRow[] }
  | { kind: 'checklist'; items: string[] }
  | { kind: 'note'; tone: 'tip' | 'timeline'; text: string }

/** Text fields of learn and overview steps may use **bold**. */
export type LessonStep = { id: string } & (
  | {
      kind: 'overview'
      title: string
      intro: string
      required: boolean
      phases: { icon: IconName; accent: Accent; eyebrow: string; title: string }[]
      source?: { name: string; meta?: string; href: string }
    }
  | {
      kind: 'watch'
      title: string
      description: string
      video: { src: string; type: string; poster?: string }
    }
  | {
      kind: 'learn'
      /** Recap questions point back here with `review`. */
      topic: string
      title: string
      intro?: string
      sections: Section[]
      /** Shown in the footer instead of the lesson disclaimer. */
      source?: string
    }
  | { kind: 'question'; question: Question }
  | { kind: 'recap'; questions: (ChoiceQuestion | TrueFalseQuestion)[] }
  | { kind: 'result' }
)

export interface Lesson {
  id: number
  /** Changes when the lesson is edited; saved progress is then discarded. */
  version: string
  title: string
  unit: string
  minutes: number
  xpPerCorrect: number
  xpForCompletion: number
  /** Practice questions offer a Skip button. */
  skippable: boolean
  disclaimer?: string
  steps: LessonStep[]
  /** Shown on the result screen. Nothing is created yet. */
  unlocked: { title: string; dueInDays: number }[]
}
