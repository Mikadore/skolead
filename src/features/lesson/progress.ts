/** Lesson progress kept in this browser only. */
import { z } from 'zod'

import { initialLessonState, type LessonState } from './logic'
import type { Lesson } from './types'

const pairs = z.record(z.string(), z.string())
const answer = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('choice'), optionId: z.string() }),
  z.object({ kind: z.literal('trueFalse'), value: z.boolean() }),
  z.object({ kind: z.literal('match'), pairs }),
  z.object({ kind: z.literal('sort'), placement: pairs }),
])
const savedSchema = z.object({
  version: z.string(),
  state: z.object({
    step: z.number().int().nonnegative(),
    checked: z.boolean(),
    draft: answer.nullable(),
    answers: z.record(z.string(), z.union([answer, z.literal('skipped')])),
    recapIndex: z.number().int().nonnegative(),
    recapAttempts: z.number().int().positive(),
    review: z.string().nullable(),
  }),
})

const key = (userId: string, lesson: Lesson) => `lesson-progress:${userId}:${lesson.id}`

/** Saved progress, or a fresh start if there is none or the lesson changed. */
export function loadProgress(userId: string, lesson: Lesson): LessonState {
  try {
    const raw = window.localStorage.getItem(key(userId, lesson))
    const saved = savedSchema.safeParse(JSON.parse(raw ?? 'null'))
    if (saved.success && saved.data.version === lesson.version) return saved.data.state
  } catch {
    // Storage is blocked or the value is damaged.
  }
  return initialLessonState
}

export function saveProgress(userId: string, lesson: Lesson, state: LessonState): void {
  try {
    window.localStorage.setItem(
      key(userId, lesson),
      JSON.stringify({ version: lesson.version, state }),
    )
  } catch {
    // Storage is full or blocked; the lesson still works.
  }
}

export function clearProgress(userId: string, lesson: Lesson): void {
  try {
    window.localStorage.removeItem(key(userId, lesson))
  } catch {
    // Storage is blocked.
  }
}
