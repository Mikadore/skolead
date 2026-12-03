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
