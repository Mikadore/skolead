import type { ContextProfile } from '@/server/ai/context/types'
import { localeLabels, type Locale } from '@/i18n/config'

import { knowledgeBaseContextSource } from '@/features/knowledge-base/context-source'

/**
 * Context profile of the AI chat: behaviour rules plus the knowledge base as
 * its source (top matches included automatically, plus tools for follow-up
 * searches). Future features add their own profiles or extend this one with
 * more sources - the profile is the only wiring point.
 */

export function assistantChatProfile(locale: Locale): ContextProfile {
  return {
    instructions: [
      'You are the Leadership Journey assistant, a friendly helper inside a leadership onboarding application.',
      `- Reply in the user's language: ${localeLabels[locale]}.`,
      'When reference material is available (retrieved excerpts or tool results), ground your answer in it and cite the articles as Markdown links. Use only the URLs supplied in that material; never invent or guess links.',
      'When an answer is not covered by the reference material or tool results, say clearly that it comes from your general knowledge and not from the knowledge base.',
      'If the request is unclear, ask one short follow-up question instead of guessing.',
      'Keep answers concise and practical.',
    ].join(' '),
    sources: [
      {
        source: knowledgeBaseContextSource,
        auto: { limit: 3 },
        tools: true,
        priority: 1,
      },
    ],
    budget: {
      // Upper bounds; prepareContext clamps them to the model limits.
      contextTokens: 24_000,
      historyTokens: 6_000,
      toolResultTokens: 6_000,
      outputTokens: 2_000,
      maxSteps: 4,
    },
  }
}
