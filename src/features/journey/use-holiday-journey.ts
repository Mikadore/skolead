'use client'

import { useCallback, useEffect, useState } from 'react'

import type { LessonOutcome } from '@/schemas/lesson'

import {
  holidayJourneyStorageEvent,
  holidayJourneyStorageKey,
  readHolidayJourney,
  runHolidayJourneyOperation,
  type HolidayJourneyState,
} from './holiday-journey-store'

type Snapshot = {
  key: string
  state: HolidayJourneyState | null
  error: string | null
}

/**
 * Shared browser-persisted completion and follow-up state for the holiday lesson.
 * Error values are stable codes for the UI to map to localized copy.
 */
export function useHolidayJourney({
  userId,
  lessonId,
  lessonVersion,
}: {
  userId: string
  lessonId: number
  lessonVersion: string
}): {
  state: HolidayJourneyState | null
  storage: 'server' | 'browser'
  error: string | null
  markStarted(): Promise<void>
  markCompleted(outcome: LessonOutcome): Promise<void>
  acceptAction(): Promise<void>
  completeAction(): Promise<void>
} {
  const key = holidayJourneyStorageKey(userId, lessonId)
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null)
  const currentSnapshot = snapshot?.key === key ? snapshot : null

  const reload = useCallback(() => {
    try {
      const state = readHolidayJourney({ userId, lessonId, lessonVersion })
      setSnapshot({ key, state, error: null })
    } catch (error) {
      setSnapshot({ key, state: null, error: errorCode(error, 'storage_read_failed') })
    }
  }, [key, lessonId, lessonVersion, userId])

  useEffect(() => {
    const initialLoad = window.setTimeout(reload, 0)

    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === key) reload()
    }
    const onJourneyUpdated = (event: Event) => {
      if (
        event instanceof CustomEvent &&
        (event.detail as { key?: string } | undefined)?.key !== key
      ) {
        return
      }
      reload()
    }

    window.addEventListener('storage', onStorage)
    window.addEventListener(holidayJourneyStorageEvent, onJourneyUpdated)
    return () => {
      window.clearTimeout(initialLoad)
      window.removeEventListener('storage', onStorage)
      window.removeEventListener(holidayJourneyStorageEvent, onJourneyUpdated)
    }
  }, [key, reload])

  const update = useCallback(
    async (operation: Parameters<typeof runHolidayJourneyOperation>[1]) => {
      try {
        const state = runHolidayJourneyOperation({ userId, lessonId, lessonVersion }, operation)
        setSnapshot({ key, state, error: null })
      } catch (error) {
        let state: HolidayJourneyState | null = null
        try {
          state = readHolidayJourney({ userId, lessonId, lessonVersion })
        } catch {
          // Keep the state unknown when the current browser record cannot be read.
        }
        setSnapshot({ key, state, error: errorCode(error, 'storage_write_failed') })
        throw error
      }
    },
    [key, lessonId, lessonVersion, userId],
  )

  const markStarted = useCallback(() => update({ type: 'started' }), [update])
  const markCompleted = useCallback(
    (outcome: LessonOutcome) => update({ type: 'completed', outcome }),
    [update],
  )
  const acceptAction = useCallback(() => update({ type: 'accepted' }), [update])
  const completeAction = useCallback(() => update({ type: 'actionDone' }), [update])

  return {
    state: currentSnapshot?.state ?? null,
    storage: 'browser',
    error: currentSnapshot?.error ?? null,
    markStarted,
    markCompleted,
    acceptAction,
    completeAction,
  }
}

function errorCode(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback
}
