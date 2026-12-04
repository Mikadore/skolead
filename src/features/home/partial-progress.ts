import { loadProgress } from '@/features/lesson/progress'
import type { Lesson } from '@/features/lesson/types'

/** True if this browser holds a started, unfinished run of the current lesson version. */
export function hasPartialProgress(userId: string, lesson: Lesson): boolean {
  const index = loadProgress(userId, lesson).step
  const step = lesson.steps[index]
  return index > 0 && step !== undefined && step.kind !== 'result'
}
