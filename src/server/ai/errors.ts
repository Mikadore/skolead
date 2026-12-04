import { APICallError, AISDKError } from 'ai'

import { getAiConfig } from '@/server/config'

import { applyFailure } from './registry'
import type { AiCandidateState } from './types'

/**
 * AI subsystem errors and failure sanitization.
 *
 * Failure reasons may end up in the admin UI and API responses, so they are
 * truncated and scrubbed of every configured credential value.
 */

/** Thrown when AI is used while disabled or no provider is configured. */
export class AiNotConfiguredError extends Error {
  constructor(message = 'AI is not configured') {
    super(message)
    this.name = 'AiNotConfiguredError'
  }
}

/** Thrown when every configured provider failed for one request. */
export class AiUnavailableError extends Error {
  constructor(message = 'All AI providers failed') {
    super(message)
    this.name = 'AiUnavailableError'
  }
}

/** Removes configured secrets and limits the length of a failure reason. */
export function sanitizeReason(reason: string): string {
  let sanitized = reason.replace(/\s+/g, ' ').trim()
  try {
    const config = getAiConfig()
    const secrets = [
      config.gemini.apiKey,
      config.groq.apiKey,
      config.openrouter.apiKey,
      config.openaiCompatible.apiKey,
    ].filter((value): value is string => Boolean(value))
    for (const secret of secrets) {
      sanitized = sanitized.replaceAll(secret, '[redacted]')
    }
  } catch {
    // Configuration unavailable; return the input unchanged.
  }
  return sanitized.slice(0, 300) || 'Unknown error'
}

interface ClassifiedFailure {
  rateLimited: boolean
  reason: string
}

/** Extracts a sanitized, short failure reason and rate-limit flag. */
export function classifyFailure(error: unknown): ClassifiedFailure {
  if (APICallError.isInstance(error)) {
    const statusCode = error.statusCode
    return {
      rateLimited: statusCode === 429,
      reason: sanitizeReason(
        `${error.name}${statusCode ? ` (${statusCode})` : ''}: ${error.message}`,
      ),
    }
  }
  if (AISDKError.isInstance(error)) {
    return { rateLimited: false, reason: sanitizeReason(`${error.name}: ${error.message}`) }
  }
  if (error instanceof Error) {
    // AbortError from timeouts, network errors and unexpected failures.
    return { rateLimited: false, reason: sanitizeReason(`${error.name}: ${error.message}`) }
  }
  return { rateLimited: false, reason: sanitizeReason(String(error)) }
}

/** Records a failure on the candidate's runtime state. */
export function recordFailure(state: AiCandidateState, error: unknown): void {
  const { rateLimited, reason } = classifyFailure(error)
  applyFailure(state, reason, rateLimited)
}

/** Convenience for tests and probes. */
export function describeError(error: unknown): string {
  return classifyFailure(error).reason
}
