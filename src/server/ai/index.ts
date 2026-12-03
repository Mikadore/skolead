import { createOpenAI } from '@ai-sdk/openai'
import { createOpenAICompatible } from '@ai-sdk/openai-compatible'
import type { LanguageModel } from 'ai'

import { getAiConfig } from '@/server/config'

/**
 * Server-side model factory. Provider initialization and model names live
 * here only - never scatter provider setup through the application.
 *
 * Credentials stay server-side; this module must not be imported by
 * client components.
 */

/** Thrown when AI is used while disabled or misconfigured. */
export class AiNotConfiguredError extends Error {
  constructor(message = 'AI is not configured') {
    super(message)
    this.name = 'AiNotConfiguredError'
  }
}

export const DEFAULT_AI_MODEL = 'gpt-4o-mini'

let cachedModel: LanguageModel | null = null

/** Returns the configured chat model, or throws a descriptive error. */
export function getModel(): LanguageModel {
  cachedModel ??= createModel()
  return cachedModel
}

function createModel(): LanguageModel {
  const config = getAiConfig()
  if (!config.enabled) {
    throw new AiNotConfiguredError('AI is disabled (set AI_ENABLED=true to use it)')
  }

  if (config.provider === 'openai') {
    const openai = createOpenAI({
      apiKey: config.apiKey,
      ...(config.baseUrl ? { baseURL: config.baseUrl } : {}),
    })
    return openai(config.model ?? DEFAULT_AI_MODEL)
  }

  if (!config.baseUrl) {
    throw new AiNotConfiguredError('AI_BASE_URL is required for the openai-compatible provider')
  }

  const provider = createOpenAICompatible({
    name: 'app-ai',
    baseURL: config.baseUrl,
    ...(config.apiKey ? { apiKey: config.apiKey } : {}),
  })
  return provider(config.model ?? DEFAULT_AI_MODEL)
}

export function resetModelCache(): void {
  cachedModel = null
}
