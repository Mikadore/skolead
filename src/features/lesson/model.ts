/** Turns a Payload lesson (one locale, depth 1) into what the player runs. */
import type { Lesson as LessonDoc, Media } from '@/payload-types'

import type {
  ChoiceQuestion,
  LessonStep,
  Lesson,
  Question,
  Section,
  TrueFalseQuestion,
} from './types'

type StepDoc = LessonDoc['steps'][number]
type SectionDoc = NonNullable<Extract<StepDoc, { blockType: 'content' }>['sections']>[number]
type RecapDoc = Extract<StepDoc, { blockType: 'recap' }>['questions'][number]
type ChoiceDoc =
  Extract<StepDoc, { blockType: 'singleChoice' }> | Extract<RecapDoc, { blockType: 'recapChoice' }>
type TrueFalseDoc =
  Extract<StepDoc, { blockType: 'trueFalse' }> | Extract<RecapDoc, { blockType: 'recapTrueFalse' }>

/** Payload gives every saved row an id; the generated types mark it optional. */
const idOf = (row: { id?: string | null }) => row.id ?? ''

function choice(doc: ChoiceDoc): ChoiceQuestion {
  const options = doc.options ?? []
  const correct = options.find((option) => option.correct)
  return {
    kind: 'choice',
    id: idOf(doc),
    prompt: doc.prompt,
    options: options.map((option) => ({ id: idOf(option), label: option.label })),
    correct: correct ? idOf(correct) : '',
    explanation: doc.explanation,
  }
}

function trueFalse(doc: TrueFalseDoc): TrueFalseQuestion {
  return {
    kind: 'trueFalse',
    id: idOf(doc),
    statement: doc.statement,
    correct: doc.correct === 'isTrue',
    explanation: doc.explanation,
  }
}

/** Fixed mixing, so the order is the same after a reload or language switch. */
function mixPairs<T>(rows: T[]): T[] {
  return [...rows.slice(-1), ...rows.slice(0, -1)]
}

/** One item from each group in turn. */
function interleave<T>(groups: T[][]): T[] {
  const longest = Math.max(0, ...groups.map((group) => group.length))
  return Array.from({ length: longest }, (_, i) =>
    groups.flatMap((group) => group.slice(i, i + 1)),
  ).flat()
}

function practiceQuestion(doc: StepDoc): Question | null {
  if (doc.blockType === 'singleChoice') return choice(doc)
  if (doc.blockType === 'trueFalse') return trueFalse(doc)
  if (doc.blockType === 'matchPairs') {
    const pairs = doc.pairs ?? []
    return {
      kind: 'match',
      id: idOf(doc),
      prompt: doc.prompt,
      left: pairs.map((pair) => ({ id: idOf(pair), label: pair.left })),
      right: mixPairs(pairs.map((pair) => ({ id: `${idOf(pair)}-right`, label: pair.right }))),
      pairs: Object.fromEntries(pairs.map((pair) => [idOf(pair), `${idOf(pair)}-right`])),
      explanation: doc.explanation,
    }
  }
  if (doc.blockType === 'sortGroups') {
    const groups = doc.groups ?? []
    return {
      kind: 'sort',
      id: idOf(doc),
      prompt: doc.prompt,
      hint: doc.hint,
      buckets: groups.map((group) => ({ id: idOf(group), label: group.label })),
      items: interleave(
        groups.map((group) =>
          (group.items ?? []).map((item) => ({ id: idOf(item), label: item.label })),
        ),
      ),
      placement: Object.fromEntries(
        groups.flatMap((group) => (group.items ?? []).map((item) => [idOf(item), idOf(group)])),
      ),
      explanation: doc.explanation,
    }
  }
  return null
}

function section(doc: SectionDoc): Section {
  switch (doc.blockType) {
    case 'infoCards':
      return {
        kind: 'cards',
        layout: doc.layout,
        items: (doc.items ?? []).map((item) => ({
          mark: item.icon ? { icon: item.icon } : { text: item.markText ?? '' },
          accent: item.accent,
          title: item.title,
          body: item.body,
        })),
      }
    case 'infoColumns':
      return {
        kind: 'columns',
        columns: (doc.columns ?? []).map((column) => ({
          icon: column.icon,
          accent: column.accent,
          title: column.title,
          items: (column.items ?? []).map(({ title, body }) => ({ title, body })),
        })),
      }
    case 'factTable':
      return {
        kind: 'table',
        rows: (doc.rows ?? []).map((row) => ({
          range: row.range,
          who: row.who,
          note: row.note,
          highlight: Boolean(row.highlight),
        })),
      }
    case 'checklist':
      return { kind: 'checklist', items: (doc.items ?? []).map((item) => item.text) }
    case 'note':
      return { kind: 'note', tone: doc.tone, text: doc.text }
  }
}

const asMedia = (value: number | Media | null | undefined) =>
  typeof value === 'object' && value?.url ? value : null

function toStep(doc: StepDoc): LessonStep | null {
  const id = idOf(doc)
  switch (doc.blockType) {
    case 'overview': {
      const { name, meta, href } = doc.source ?? {}
      return {
        id,
        kind: 'overview',
        title: doc.title,
        intro: doc.intro,
        required: Boolean(doc.required),
        phases: (doc.phases ?? []).map(({ icon, accent, eyebrow, title }) => ({
          icon,
          accent,
          eyebrow,
          title,
        })),
        source: name && href ? { name, href, meta: meta ?? undefined } : undefined,
      }
    }
    case 'video': {
      const video = asMedia(doc.video)
      if (!video?.url) return null
      return {
        id,
        kind: 'watch',
        title: doc.title,
        description: doc.description,
        video: {
          src: video.url,
          type: video.mimeType ?? 'video/mp4',
          poster: asMedia(doc.poster)?.url ?? undefined,
        },
      }
    }
    case 'content':
      return {
        id,
        kind: 'learn',
        topic: doc.topic,
        title: doc.title,
        intro: doc.intro ?? undefined,
        sections: (doc.sections ?? []).map(section),
        source: doc.source ?? undefined,
      }
    case 'recap':
      return {
        id,
        kind: 'recap',
        questions: doc.questions.map((question) => ({
          ...(question.blockType === 'recapChoice' ? choice(question) : trueFalse(question)),
          review: question.reviewTopic ?? undefined,
        })),
      }
    default: {
      const question = practiceQuestion(doc)
      return question ? { id, kind: 'question', question } : null
    }
  }
}

export function toLesson(doc: LessonDoc): Lesson {
  return {
    id: doc.id,
    version: doc.updatedAt,
    title: doc.title,
    unit: doc.unit,
    minutes: doc.minutes,
    xpPerCorrect: doc.xpPerCorrect,
    xpForCompletion: doc.xpForCompletion,
    skippable: Boolean(doc.skippable),
    disclaimer: doc.disclaimer ?? undefined,
    unlocked: (doc.unlocked ?? []).map(({ title, dueInDays }) => ({ title, dueInDays })),
    steps: [...doc.steps.flatMap((step) => toStep(step) ?? []), { id: 'result', kind: 'result' }],
  }
}
