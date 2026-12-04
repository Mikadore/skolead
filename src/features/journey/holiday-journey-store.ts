import { z } from 'zod'

import { lessonOutcomeSchema, type LessonOutcome } from '@/schemas/lesson'

const actionStatuses = ['locked', 'suggested', 'accepted', 'done'] as const
const lessonStatuses = ['not_started', 'in_progress', 'completed'] as const

const persistedRecordSchema = z.strictObject({
  lessonVersion: z.string().min(1),
  lesson: z.enum(lessonStatuses),
  action: z.enum(actionStatuses),
  outcome: lessonOutcomeSchema.nullable(),
})

type SavedJourney = z.infer<typeof persistedRecordSchema>

export type HolidayJourneyState = {
  lesson: (typeof lessonStatuses)[number]
  action: (typeof actionStatuses)[number]
}

export type HolidayJourneyInput = {
  userId: string
  lessonId: number
  lessonVersion: string
}

export type HolidayJourneyOperation =
  | { type: 'started' }
  | { type: 'completed'; outcome: LessonOutcome }
  | { type: 'accepted' }
  | { type: 'actionDone' }

export const holidayJourneyStorageEvent = 'holiday-journey-updated'

export function holidayJourneyStorageKey(userId: string, lessonId: number): string {
  return `holiday-journey:${encodeURIComponent(userId)}:${lessonId}`
}

function parseSavedJourney(raw: string | null): SavedJourney | null {
  if (raw === null) return null

  let value: unknown
  try {
    value = JSON.parse(raw)
  } catch {
    throw new Error('saved_state_invalid')
  }

  const parsed = persistedRecordSchema.safeParse(value)
  if (!parsed.success) throw new Error('saved_state_invalid')
  return parsed.data
}

function readSavedJourney(key: string): SavedJourney | null {
  try {
    return parseSavedJourney(window.localStorage.getItem(key))
  } catch (error) {
    if (error instanceof Error && error.message === 'saved_state_invalid') throw error
    throw new Error('storage_read_failed')
  }
}

function writeSavedJourney(key: string, journey: SavedJourney): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(journey))
  } catch {
    throw new Error('storage_write_failed')
  }

  try {
    window.dispatchEvent(new CustomEvent(holidayJourneyStorageEvent, { detail: { key } }))
  } catch {
    // Same-tab subscribers are an enhancement; localStorage is the source of truth.
  }
}

function visibleState(saved: SavedJourney | null, lessonVersion: string): HolidayJourneyState {
  if (!saved) return { lesson: 'not_started', action: 'locked' }

  const currentVersion = saved.lessonVersion === lessonVersion
  return {
    lesson: currentVersion ? saved.lesson : 'not_started',
    action: currentVersion
      ? saved.action
      : saved.action === 'accepted' || saved.action === 'done'
        ? saved.action
        : 'locked',
  }
}

export function readHolidayJourney(input: HolidayJourneyInput): HolidayJourneyState {
  const saved = readSavedJourney(holidayJourneyStorageKey(input.userId, input.lessonId))
  return visibleState(saved, input.lessonVersion)
}

export function runHolidayJourneyOperation(
  input: HolidayJourneyInput,
  operation: HolidayJourneyOperation,
): HolidayJourneyState {
  const key = holidayJourneyStorageKey(input.userId, input.lessonId)
  const saved = readSavedJourney(key)
  let next = saved

  switch (operation.type) {
    case 'started':
      if (saved?.lessonVersion === input.lessonVersion && saved.lesson !== 'not_started') break
      next = {
        lessonVersion: input.lessonVersion,
        lesson: 'in_progress',
        action: saved?.action === 'accepted' || saved?.action === 'done' ? saved.action : 'locked',
        outcome: null,
      }
      break

    case 'completed': {
      const parsed = lessonOutcomeSchema.safeParse(operation.outcome)
      if (!parsed.success || parsed.data.lessonId !== input.lessonId) {
        throw new Error('invalid_completion')
      }
      if (saved?.lessonVersion === input.lessonVersion && saved.lesson === 'completed') break
      next = {
        lessonVersion: input.lessonVersion,
        lesson: 'completed',
        action:
          saved?.action === 'accepted' || saved?.action === 'done' ? saved.action : 'suggested',
        outcome: parsed.data,
      }
      break
    }

    case 'accepted': {
      const state = visibleState(saved, input.lessonVersion)
      if (state.action === 'accepted' || state.action === 'done') break
      if (state.action !== 'suggested' || !saved) throw new Error('lesson_completion_required')
      next = { ...saved, action: 'accepted' }
      break
    }

    case 'actionDone': {
      const state = visibleState(saved, input.lessonVersion)
      if (state.action === 'done') break
      if (state.action !== 'accepted' || !saved) throw new Error('action_acceptance_required')
      next = { ...saved, action: 'done' }
      break
    }
  }

  if (next !== saved && next !== null) writeSavedJourney(key, next)
  return visibleState(next, input.lessonVersion)
}
