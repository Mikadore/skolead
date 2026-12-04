import { z } from 'zod'

import { slugSchema } from './knowledge-base'

/**
 * Shared lesson contracts: option lists for the Payload collection, the format
 * of the seed files in src/content/lessons and the lesson outcome.
 */

export const lessonIcons = ['calendar', 'phone', 'lock', 'users', 'shield', 'zap'] as const
export const lessonAccents = ['blue', 'amber', 'violet', 'green'] as const
export const cardLayouts = ['cards', 'list'] as const
export const noteTones = ['tip', 'timeline'] as const

export type LessonIcon = (typeof lessonIcons)[number]
export type LessonAccent = (typeof lessonAccents)[number]

/** A text in the seed files; both languages are required. */
const text = z.object({ en: z.string().min(1), cs: z.string().min(1) })
const mediaFileName = z.string().regex(/^[a-z0-9-]+\.(webp|png|jpg|mp4|webm)$/)

const infoItem = z.strictObject({
  icon: z.enum(lessonIcons).optional(),
  markText: z.string().max(3).optional(),
  accent: z.enum(lessonAccents),
  title: text,
  body: text,
})

const section = z.discriminatedUnion('blockType', [
  z.strictObject({
    blockType: z.literal('infoCards'),
    layout: z.enum(cardLayouts),
    items: z.array(infoItem).min(1),
  }),
  z.strictObject({
    blockType: z.literal('infoColumns'),
    columns: z
      .array(
        z.strictObject({
          icon: z.enum(lessonIcons),
          accent: z.enum(lessonAccents),
          title: text,
          items: z.array(z.strictObject({ title: text, body: text })).min(1),
        }),
      )
      .min(1),
  }),
  z.strictObject({
    blockType: z.literal('factTable'),
    rows: z
      .array(z.strictObject({ range: text, who: text, note: text, highlight: z.boolean() }))
      .min(1),
  }),
  z.strictObject({
    blockType: z.literal('checklist'),
    items: z.array(z.strictObject({ text })).min(1),
  }),
  z.strictObject({ blockType: z.literal('note'), tone: z.enum(noteTones), text }),
])

const choiceFields = {
  prompt: text,
  options: z
    .array(z.strictObject({ label: text, correct: z.boolean() }))
    .min(2)
    .refine((options) => options.filter((option) => option.correct).length === 1, {
      message: 'Mark exactly one option as correct.',
    }),
  explanation: text,
}
const trueFalseFields = {
  statement: text,
  correct: z.enum(['isTrue', 'isFalse']),
  explanation: text,
}

const recapQuestion = z.discriminatedUnion('blockType', [
  z.strictObject({
    blockType: z.literal('recapChoice'),
    ...choiceFields,
    reviewTopic: slugSchema.optional(),
  }),
  z.strictObject({
    blockType: z.literal('recapTrueFalse'),
    ...trueFalseFields,
    reviewTopic: slugSchema.optional(),
  }),
])

const step = z.discriminatedUnion('blockType', [
  z.strictObject({
    blockType: z.literal('overview'),
    required: z.boolean(),
    title: text,
    intro: text,
    phases: z.array(
      z.strictObject({
        icon: z.enum(lessonIcons),
        accent: z.enum(lessonAccents),
        eyebrow: text,
        title: text,
      }),
    ),
    source: z.strictObject({ name: text, meta: text, href: z.string().min(1) }).optional(),
  }),
  z.strictObject({
    blockType: z.literal('video'),
    title: text,
    description: text,
    video: mediaFileName,
    poster: mediaFileName.optional(),
  }),
  z.strictObject({
    blockType: z.literal('content'),
    topic: slugSchema,
    title: text,
    intro: text.optional(),
    sections: z.array(section),
    source: text.optional(),
  }),
  z.strictObject({ blockType: z.literal('singleChoice'), ...choiceFields }),
  z.strictObject({ blockType: z.literal('trueFalse'), ...trueFalseFields }),
  z.strictObject({
    blockType: z.literal('matchPairs'),
    prompt: text,
    pairs: z.array(z.strictObject({ left: text, right: text })).min(2),
    explanation: text,
  }),
  z.strictObject({
    blockType: z.literal('sortGroups'),
    prompt: text,
    hint: text,
    groups: z
      .array(
        z.strictObject({ label: text, items: z.array(z.strictObject({ label: text })).min(1) }),
      )
      .min(2),
    explanation: text,
  }),
  z.strictObject({ blockType: z.literal('recap'), questions: z.array(recapQuestion).min(1) }),
])

export const lessonFileSchema = z.strictObject({
  slug: slugSchema,
  title: text,
  unit: text,
  minutes: z.number().int().positive(),
  xpPerCorrect: z.number().int().nonnegative(),
  xpForCompletion: z.number().int().nonnegative(),
  skippable: z.boolean(),
  disclaimer: text.optional(),
  unlocked: z.array(z.strictObject({ title: text, dueInDays: z.number().int().nonnegative() })),
  steps: z.array(step).min(1),
})

export type LessonFile = z.infer<typeof lessonFileSchema>

/** What a finished lesson reports. Not sent or stored yet (see README). */
export const lessonOutcomeSchema = z.object({
  lessonId: z.number().int(),
  completedAt: z.iso.datetime(),
  xp: z.number().int().nonnegative(),
  recapAttempts: z.number().int().positive(),
})

export type LessonOutcome = z.infer<typeof lessonOutcomeSchema>
