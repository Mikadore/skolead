import type { Lesson, Question } from './types'

export type Answer =
  | { kind: 'choice'; optionId: string }
  | { kind: 'trueFalse'; value: boolean }
  | { kind: 'match'; pairs: Record<string, string> }
  | { kind: 'sort'; placement: Record<string, string> }

/** A choice is picked, every left item is paired or every item is sorted. */
export function isComplete(question: Question, answer: Answer | null): answer is Answer {
  if (!answer || answer.kind !== question.kind) return false
  if (question.kind === 'match' && answer.kind === 'match') {
    return question.left.every((item) => answer.pairs[item.id] !== undefined)
  }
  if (question.kind === 'sort' && answer.kind === 'sort') {
    return question.items.every((item) => answer.placement[item.id] !== undefined)
  }
  return true
}

export function isCorrect(question: Question, answer: Answer): boolean {
  switch (question.kind) {
    case 'choice':
      return answer.kind === 'choice' && answer.optionId === question.correct
    case 'trueFalse':
      return answer.kind === 'trueFalse' && answer.value === question.correct
    case 'match':
      return (
        answer.kind === 'match' &&
        Object.entries(question.pairs).every(([left, right]) => answer.pairs[left] === right)
      )
    case 'sort':
      return (
        answer.kind === 'sort' &&
        Object.entries(question.placement).every(
          ([item, bucket]) => answer.placement[item] === bucket,
        )
      )
  }
}

export type Recorded = Answer | 'skipped'

export interface LessonState {
  /** Index into lesson.steps. */
  step: number
  /** The current question was checked and shows feedback. */
  checked: boolean
  /** Selection for the current question, before it is checked. */
  draft: Answer | null
  /** Last answer per question id (practice and recap). */
  answers: Record<string, Recorded>
  recapIndex: number
  /** Recap attempts started, including the current one. */
  recapAttempts: number
  /** After a recap miss: the topic to review before retaking. */
  review: string | null
}

export type LessonAction =
  | { type: 'select'; answer: Answer | null }
  | { type: 'check' }
  | { type: 'continue' }
  | { type: 'skip' }
  | { type: 'retake' }

export const initialLessonState: LessonState = {
  step: 0,
  checked: false,
  draft: null,
  answers: {},
  recapIndex: 0,
  recapAttempts: 1,
  review: null,
}

/** The question shown in the current step, if any. */
export function currentQuestion(lesson: Lesson, state: LessonState): Question | null {
  const step = lesson.steps[state.step]
  if (step?.kind === 'question') return step.question
  if (step?.kind === 'recap' && !state.review) return step.questions[state.recapIndex] ?? null
  return null
}

function next(state: LessonState): LessonState {
  return { ...state, step: state.step + 1, checked: false, draft: null }
}

export function lessonReducer(lesson: Lesson) {
  return function reduce(state: LessonState, action: LessonAction): LessonState {
    const step = lesson.steps[state.step]
    const question = currentQuestion(lesson, state)

    switch (action.type) {
      case 'select':
        return state.checked ? state : { ...state, draft: action.answer }

      case 'check':
        if (!question || state.checked || !isComplete(question, state.draft)) return state
        return {
          ...state,
          checked: true,
          answers: { ...state.answers, [question.id]: state.draft },
        }

      case 'skip':
        // Only practice questions can be skipped; the recap cannot.
        if (step?.kind !== 'question' || state.checked) return state
        return next({ ...state, answers: { ...state.answers, [step.question.id]: 'skipped' } })

      case 'retake':
        if (!state.review) return state
        return {
          ...state,
          review: null,
          recapIndex: 0,
          recapAttempts: state.recapAttempts + 1,
          checked: false,
          draft: null,
        }

      case 'continue': {
        if (step?.kind === 'overview' || step?.kind === 'watch' || step?.kind === 'learn') {
          return next(state)
        }
        if (step?.kind === 'question') return state.checked ? next(state) : state
        if (step?.kind === 'recap' && question && state.checked) {
          const answer = state.answers[question.id]
          const correct =
            answer !== undefined && answer !== 'skipped' && isCorrect(question, answer)
          if (!correct) {
            // Review the question's topic, or the first learn step.
            const firstLearn = lesson.steps.find((candidate) => candidate.kind === 'learn')
            const fallback = firstLearn?.kind === 'learn' ? firstLearn.topic : null
            const review = step.questions[state.recapIndex]?.review ?? fallback
            if (!review) return { ...state, recapIndex: 0, checked: false, draft: null }
            return { ...state, review, checked: false, draft: null }
          }
          if (state.recapIndex + 1 >= step.questions.length) return next(state)
          return { ...state, recapIndex: state.recapIndex + 1, checked: false, draft: null }
        }
        return state
      }
    }
  }
}

/** XP: a completion bonus plus points per correct practice answer. */
export function earnedXp(lesson: Lesson, answers: Record<string, Recorded>): number {
  const correct = lesson.steps.filter((step) => {
    if (step.kind !== 'question') return false
    const answer = answers[step.question.id]
    return answer !== undefined && answer !== 'skipped' && isCorrect(step.question, answer)
  }).length
  return lesson.xpForCompletion + correct * lesson.xpPerCorrect
}
