import { createGroq } from '@ai-sdk/groq'
import { createGoogleGenerativeAI } from '@ai-sdk/google'
import { createOpenAICompatible } from '@ai-sdk/openai-compatible'
import type { LanguageModel } from 'ai'

import { getAiConfig } from '@/server/config'

import type { AiCandidate } from './types'

/**
 * Server-side model factory. Provider initialization and model names live
 * here only. Credentials stay server-side; this module must never be
 * imported by client components.
 */

const OPENROUTER_BASE_URL = 'https://openrouter.ai/api/v1'

const cache = new Map<string, LanguageModel>()

/** Returns the provider client model for one candidate (cached per id). */
export function getModelForCandidate(candidate: AiCandidate): LanguageModel {
  const cached = cache.get(candidate.id)
  if (cached) return cached

  const config = getAiConfig()
  let model: LanguageModel

  switch (candidate.provider) {
    case 'gemini': {
      if (!config.gemini.apiKey) throw new Error('GEMINI_API_KEY is not configured')
      const provider = createGoogleGenerativeAI({ apiKey: config.gemini.apiKey })
      model = provider(candidate.modelId)
      break
    }
    case 'groq': {
      if (!config.groq.apiKey) throw new Error('GROQ_API_KEY is not configured')
      const provider = createGroq({ apiKey: config.groq.apiKey })
      model = provider(candidate.modelId)
      break
    }
    case 'openrouter': {
      if (!config.openrouter.apiKey) throw new Error('OPENROUTER_API_KEY is not configured')
      const provider = createOpenAICompatible({
        name: 'openrouter',
        baseURL: OPENROUTER_BASE_URL,
        apiKey: config.openrouter.apiKey,
      })
      model = provider(candidate.modelId)
      break
    }
    case 'openai-compatible': {
      if (!config.openaiCompatible.baseUrl) {
        throw new Error('AI_BASE_URL is required for the openai-compatible provider')
      }
      const provider = createOpenAICompatible({
        name: 'app-ai',
        baseURL: config.openaiCompatible.baseUrl,
        ...(config.openaiCompatible.apiKey ? { apiKey: config.openaiCompatible.apiKey } : {}),
      })
      model = provider(candidate.modelId)
      break
    }
  }

  cache.set(candidate.id, model)
  return model
}

/** Test/dev helper: drops cached provider clients. */
export function resetModelCache(): void {
  cache.clear()
}
