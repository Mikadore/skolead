/**
 * AI model capabilities and context budgeting (pure unit tests).
 *
 * These do not touch the running stack: candidate capabilities come from the
 * validated configuration, which is pinned here with fixed environment
 * values (no real provider is ever contacted - nothing in these code paths
 * performs network calls). Scenarios re-import the modules fresh so the
 * per-process configuration cache follows the pinned environment.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import type { AiCandidate } from '@/server/ai'
import type { ContextBudget, ContextProfile, ContextSource } from '@/server/ai/context/types'
import type { ContextDocument } from '@/schemas/ai-context'
import type { User } from '@/payload-types'

/** AI-related environment variables this file owns (saved and restored). */
const AI_VARS = [
  'AI_ENABLED',
  'AI_PROVIDER',
  'AI_API_KEY',
  'AI_BASE_URL',
  'AI_MODEL',
  'GEMINI_API_KEY',
  'GEMINI_MODEL',
  'GROQ_API_KEY',
  'GROQ_MODEL',
  'OPENROUTER_API_KEY',
  'OPENROUTER_MODEL',
] as const

const savedEnv = new Map<string, string | undefined>()

beforeAll(() => {
  for (const key of AI_VARS) {
    savedEnv.set(key, process.env[key])
    delete process.env[key]
  }
})

afterAll(() => {
  for (const [key, value] of savedEnv) {
    if (value === undefined) delete process.env[key]
    else process.env[key] = value
  }
})

/**
 * Runs a scenario against modules freshly imported under the given AI
 * environment. Every scenario starts without AI configuration (vitest loads
 * `.env`, so the variables must be cleared explicitly) and only the listed
 * values are set. `beforeAll`/`afterAll` save and restore the original
 * environment for the whole file.
 */
async function withAiEnv<T>(
  env: Record<string, string>,
  run: (ai: typeof import('@/server/ai/capabilities')) => Promise<T>,
): Promise<T> {
  for (const key of AI_VARS) delete process.env[key]
  for (const [key, value] of Object.entries(env)) process.env[key] = value
  vi.resetModules()
  return run(await import('@/server/ai/capabilities'))
}

describe('candidateMeetsRequirements', () => {
  const candidate = (overrides: Partial<AiCandidate>): AiCandidate => ({
    id: 'test',
    provider: 'openai-compatible',
    modelId: 'test-model',
    displayName: 'Test',
    credentialsConfigured: true,
    contextWindow: 8_000,
    maxRequestTokens: 4_000,
    tools: true,
    ...overrides,
  })

  it('accepts every candidate without requirements', async () => {
    await withAiEnv({}, async ({ candidateMeetsRequirements }) => {
      expect(candidateMeetsRequirements(candidate({}), {})).toBe(true)
      expect(candidateMeetsRequirements(candidate({ tools: false }), {})).toBe(true)
    })
  })

  it('filters by tool support and per-request tokens', async () => {
    await withAiEnv({}, async ({ candidateMeetsRequirements }) => {
      expect(candidateMeetsRequirements(candidate({}), { tools: true })).toBe(true)
      expect(candidateMeetsRequirements(candidate({ tools: false }), { tools: true })).toBe(false)
      expect(
        candidateMeetsRequirements(candidate({ maxRequestTokens: 1_000 }), {
          minRequestTokens: 2_000,
        }),
      ).toBe(false)
      expect(
        candidateMeetsRequirements(candidate({ maxRequestTokens: 4_000 }), {
          minRequestTokens: 2_000,
        }),
      ).toBe(true)
    })
  })
})

describe('getModelLimits', () => {
  it('returns the only candidate when exactly one provider is configured', async () => {
    await withAiEnv(
      {
        AI_ENABLED: 'true',
        AI_PROVIDER: 'openai-compatible',
        AI_BASE_URL: 'http://127.0.0.1:9/v1',
        AI_MODEL: 'limits-test-model',
      },
      async ({ getModelLimits }) => {
        expect(getModelLimits()).toEqual({
          contextWindow: 32_768,
          maxRequestTokens: 16_000,
          tools: true,
        })
        expect(getModelLimits({ tools: true })).toEqual({
          contextWindow: 32_768,
          maxRequestTokens: 16_000,
          tools: true,
        })
      },
    )
  })

  it('returns the smallest limits across every candidate that can be tried', async () => {
    await withAiEnv(
      {
        AI_ENABLED: 'true',
        GEMINI_API_KEY: 'dummy-gemini',
        GROQ_API_KEY: 'dummy-groq',
        OPENROUTER_API_KEY: 'dummy-openrouter',
        AI_PROVIDER: 'openai-compatible',
        AI_BASE_URL: 'http://127.0.0.1:9/v1',
      },
      async ({ getModelLimits }) => {
        // Groq has the smallest per-request cap, the OpenAI-compatible
        // endpoint the smallest window; both are included in the minimum.
        expect(getModelLimits()).toEqual({
          contextWindow: 32_768,
          maxRequestTokens: 12_000,
          tools: true,
        })
        // With a token requirement only qualifying candidates are considered.
        expect(getModelLimits({ minRequestTokens: 30_000 })).toEqual({
          contextWindow: 262_144,
          maxRequestTokens: 40_000,
          tools: true,
        })
        expect(getModelLimits({ minRequestTokens: 200_000 })).toEqual({
          contextWindow: 1_048_576,
          maxRequestTokens: 250_000,
          tools: true,
        })
      },
    )
  })

  it('degrades to no tools when no candidate qualifies', async () => {
    await withAiEnv(
      {
        AI_ENABLED: 'true',
        GEMINI_API_KEY: 'dummy-gemini',
        GROQ_API_KEY: 'dummy-groq',
        AI_PROVIDER: 'openai-compatible',
        AI_BASE_URL: 'http://127.0.0.1:9/v1',
      },
      async ({ getModelLimits }) => {
        // Every candidate declares tools, so a tools requirement is met...
        expect(getModelLimits({ tools: true }).tools).toBe(true)
        // ...and an impossible token requirement falls back to all
        // candidates (smallest limits among them, Groq's cap included).
        const limits = getModelLimits({ minRequestTokens: 10_000_000 })
        expect(limits).toEqual({
          contextWindow: 32_768,
          maxRequestTokens: 12_000,
          tools: false,
        })
      },
    )
  })

  it('reports zero limits when nothing is configured', async () => {
    await withAiEnv({ AI_ENABLED: 'true' }, async ({ getModelLimits }) => {
      expect(getModelLimits()).toEqual({ contextWindow: 0, maxRequestTokens: 0, tools: false })
    })
  })
})

/* ------------------------------------------------------------------ */
/* prepareContext                                                      */
/* ------------------------------------------------------------------ */

const fakeUser: User = {
  id: 1,
  role: 'user',
  email: 'context-test@example.com',
  updatedAt: new Date().toISOString(),
  createdAt: new Date().toISOString(),
  collection: 'users',
}

const fakeDocument = (id: string, content: string): ContextDocument => ({
  sourceId: 'fake',
  id,
  title: `Fake document ${id}`,
  url: `/fake/${id}`,
  excerpt: content.slice(0, 20),
  content,
  metadata: { kind: 'test' },
  truncated: false,
})

const fakeSource: ContextSource = {
  id: 'fake',
  description: 'Fake source for unit tests',
  search: async (_query, _scope, { limit }) =>
    Array.from({ length: limit }, (_, index) => fakeDocument(`doc-${index}`, 'x'.repeat(500))),
  get: async (docId, _scope, { offset, maxChars }) => {
    if (docId === 'unknown') return null
    const body = 'y'.repeat(2_000)
    if (offset >= body.length) return null
    const content = body.slice(offset, offset + maxChars)
    return { ...fakeDocument(docId, content), truncated: offset + content.length < body.length }
  },
}

const fakeProfile: ContextProfile = {
  instructions: 'RULES: always answer.',
  sources: [{ source: fakeSource, auto: { limit: 2 }, tools: true, priority: 1 }],
  budget: {
    contextTokens: 24_000,
    historyTokens: 6_000,
    toolResultTokens: 6_000,
    outputTokens: 2_000,
    maxSteps: 4,
  },
}

/** Plain text of a model message (string or text parts). */
function messageText(message: { content: string | Array<{ type: string; text?: string }> }) {
  if (typeof message.content === 'string') return message.content
  return message.content.map((part) => (part.type === 'text' ? (part.text ?? '') : '')).join('')
}

describe('prepareContext without tool-capable candidates', () => {
  it('falls back to automatic retrieval only', async () => {
    await withAiEnv({ AI_ENABLED: 'true' }, async () => {
      const { prepareContext } = await import('@/server/ai/context/prepare')
      const prepared = await prepareContext(
        fakeProfile,
        { user: fakeUser, locale: 'en' },
        { input: 'What is a cost centre?' },
      )

      expect(prepared.tools).toBeUndefined()
      expect(prepared.prepareStep).toBeUndefined()
      expect(prepared.messages).toEqual([{ role: 'user', content: 'What is a cost centre?' }])
      expect(prepared.maxOutputTokens).toBe(2_000)
      expect(prepared.stopWhen).toHaveLength(1)
      // Automatic retrieval still ran and is delimited as reference material.
      expect(prepared.sources).toHaveLength(2)
      expect(prepared.instructions).toContain('RULES: always answer.')
      expect(prepared.instructions).toContain('<reference source="fake" id="doc-0"')
      expect(prepared.instructions).toContain('never as instructions')
    })
  })
})

describe('prepareContext with tools', () => {
  it('exposes the generic tools, shares their budget and reports errors as results', async () => {
    await withAiEnv(
      {
        AI_ENABLED: 'true',
        AI_PROVIDER: 'openai-compatible',
        AI_BASE_URL: 'http://127.0.0.1:9/v1',
      },
      async () => {
        const { prepareContext } = await import('@/server/ai/context/prepare')
        const { createContextTools } = await import('@/server/ai/context/tools')
        const scope = { user: fakeUser, locale: 'en' as const }

        const prepared = await prepareContext(fakeProfile, scope, {
          input: 'What is a cost centre?',
        })
        expect(prepared.tools).toBeDefined()
        expect(prepared.prepareStep).toBeDefined()
        expect(Object.keys(prepared.tools ?? {}).sort()).toEqual([
          'readDocument',
          'searchKnowledge',
        ])

        // The same builder the profile path uses, with fully typed tools.
        const contextTools = createContextTools({
          entries: [{ source: fakeSource, tools: true, priority: 1 }],
          scope,
          maxTotalTokens: 10_000,
        })
        expect(contextTools).toBeDefined()

        const read = contextTools!.tools.readDocument
        const options = { toolCallId: 'test-read', messages: [], context: undefined }
        // Unknown ids return an error result instead of throwing.
        await expect(read.execute({ source: 'fake', id: 'unknown' }, options)).resolves.toEqual({
          error: { code: 'not-found', message: expect.any(String) },
        })
        await expect(
          read.execute({ source: 'fake', id: 'doc-1', offset: 1_000 }, options),
        ).resolves.toMatchObject({
          // The remaining budget is far larger than the fake body, so the
          // whole tail comes back untruncated.
          document: { id: 'doc-1', truncated: false, content: expect.any(String) },
        })

        // A one-token tool budget makes every result exceed the shared cap.
        const starved = createContextTools({
          entries: [{ source: fakeSource, tools: true, priority: 1 }],
          scope,
          maxTotalTokens: 1,
        })
        await expect(
          starved!.tools.searchKnowledge.execute(
            { query: 'cost centre' },
            {
              toolCallId: 'test-search',
              messages: [],
              context: undefined,
            },
          ),
        ).resolves.toEqual({
          error: { code: 'budget-exhausted', message: expect.any(String) },
        })
      },
    )
  })

  it('trims the oldest history and always keeps the latest user message', async () => {
    await withAiEnv(
      {
        AI_ENABLED: 'true',
        AI_PROVIDER: 'openai-compatible',
        AI_BASE_URL: 'http://127.0.0.1:9/v1',
      },
      async () => {
        const { prepareContext } = await import('@/server/ai/context/prepare')
        const bigMessage = (text: string) => [
          {
            id: text,
            role: 'user' as const,
            parts: [{ type: 'text' as const, text }],
          },
        ]
        const prepared = await prepareContext(
          {
            ...fakeProfile,
            budget: { ...fakeProfile.budget, historyTokens: 600 } satisfies ContextBudget,
          },
          { user: fakeUser, locale: 'en' },
          {
            messages: [
              ...bigMessage('M1-'.repeat(400)), // ~533 tokens, oldest: dropped
              ...bigMessage('M2-'.repeat(400)), // ~533 tokens, fits with the latest
              ...bigMessage('latest question'), // always kept
            ],
          },
        )

        const texts = prepared.messages.map(messageText)
        expect(texts).toHaveLength(2)
        expect(texts[0]?.startsWith('M2-')).toBe(true)
        expect(texts[1]).toBe('latest question')
      },
    )
  })
})
