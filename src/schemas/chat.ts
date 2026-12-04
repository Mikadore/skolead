import { z } from 'zod'

import { localeSchema } from '@/i18n/config'

/**
 * Contract for POST /api/chat. Text-only chat messages, deliberately
 * conservative limits. The AI SDK `UIMessage` shape is validated loosely;
 * only text parts are supported in this scaffold.
 *
 * Clients may send only `user` and `assistant` messages; the server prompt
 * (`system`) is constructed by the endpoint itself and cannot be injected.
 */

export const MAX_CHAT_MESSAGES = 50
export const MAX_CHAT_TEXT_LENGTH = 8_000
export const MAX_CHAT_BODY_BYTES = 64 * 1024

export const chatTextPartSchema = z.object({
  type: z.literal('text'),
  text: z.string().min(1).max(MAX_CHAT_TEXT_LENGTH),
})

export const chatMessageSchema = z.object({
  id: z.string().min(1).max(256).optional(),
  role: z.enum(['user', 'assistant']),
  parts: z.array(chatTextPartSchema).min(1).max(20),
})

export const chatRequestSchema = z.object({
  messages: z.array(chatMessageSchema).min(1).max(MAX_CHAT_MESSAGES),
  locale: localeSchema.optional(),
})

export type ChatMessage = z.infer<typeof chatMessageSchema>
export type ChatRequest = z.infer<typeof chatRequestSchema>

/**
 * Fits the client's chat history to the contract above. `useChat` history also
 * holds non-text parts (such as `step-start`) and can hold empty replies after a
 * failed or stopped request. Keeps text only and drops the oldest messages once
 * the history is too long.
 */
export function toChatRequestMessages(
  messages: ReadonlyArray<{
    id: string
    role: string
    parts: ReadonlyArray<{ type: string; text?: string }>
  }>,
): ChatMessage[] {
  const history: ChatMessage[] = messages.flatMap(({ id, role, parts }) => {
    if (role !== 'user' && role !== 'assistant') return []
    // Long replies are cut; a too-long user message is left for the server to reject.
    const text = parts
      .flatMap((part) => (part.type === 'text' && part.text ? [part.text] : []))
      .join('\n\n')
    if (!text) return []
    const fitted = role === 'assistant' ? text.slice(0, MAX_CHAT_TEXT_LENGTH) : text
    return [{ id, role, parts: [{ type: 'text', text: fitted }] }]
  })

  // Leave room in the byte limit for the rest of the request body.
  const maxBytes = MAX_CHAT_BODY_BYTES - 1024
  const encoder = new TextEncoder()
  while (
    history.length > 1 &&
    (history.length > MAX_CHAT_MESSAGES ||
      encoder.encode(JSON.stringify(history)).byteLength > maxBytes ||
      history[0].role !== 'user')
  ) {
    history.shift()
  }
  return history
}
