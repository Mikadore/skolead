import type { UIMessage } from 'ai'
import { streamText } from 'ai'
import { cookies } from 'next/headers'

import { defaultLocale, isLocale, localeCookieName } from '@/i18n/config'
import { AiNotConfiguredError, AiUnavailableError, getAiModel } from '@/server/ai'
import { requireUser, ForbiddenError, UnauthorizedError } from '@/server/auth'
import { ConfigurationError } from '@/server/config'
import {
  chatRequestSchema,
  MAX_CHAT_BODY_BYTES,
  type ChatMessage,
  type ChatMessageMetadata,
} from '@/schemas/chat'
import { assistantChatProfile } from '@/features/assistant/profile'
import { prepareContext } from '@/server/ai/context/prepare'
import { toDocumentRef } from '@/server/ai/context/tools'
import { getPayloadClient } from '@/server/payload'

/**
 * Knowledge-aware streaming chat: POST /api/chat
 *
 * Uses the AI SDK's native UI message streaming protocol. Not part of
 * tRPC - streaming responses must not pass through the tRPC batch protocol.
 *
 * - Authenticated through the application auth boundary.
 * - Input validated with Zod and size-limited.
 * - Locale-aware: the profile instructs the model to answer in the locale.
 * - Context comes from `prepareContext` (assistant profile): automatically
 *   retrieved knowledge base articles plus generic search/read tools.
 * - Uses the routed AI model (provider order, health checks, fallback) and
 *   reports the chosen model per step as message metadata.
 * - Returns a clear error when AI is unavailable.
 * - Provider credentials stay server-side.
 */

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(request: Request): Promise<Response> {
  try {
    // Authentication through the application boundary.
    await requireUser(request.headers)

    const contentLength = Number(request.headers.get('content-length') ?? '0')
    if (Number.isFinite(contentLength) && contentLength > MAX_CHAT_BODY_BYTES) {
      return Response.json({ error: 'payload-too-large' }, { status: 413 })
    }

    // Read the body with a running byte count so chunked (or missing
    // Content-Length) requests cannot bypass the size limit.
    let bodyText = ''
    const reader = request.body?.getReader()
    if (reader) {
      const decoder = new TextDecoder()
      let received = 0
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        received += value.byteLength
        if (received > MAX_CHAT_BODY_BYTES) {
          void reader.cancel()
          return Response.json({ error: 'payload-too-large' }, { status: 413 })
        }
        bodyText += decoder.decode(value, { stream: true })
      }
      bodyText += decoder.decode()
    }

    let rawBody: unknown
    try {
      rawBody = JSON.parse(bodyText)
    } catch {
      return Response.json({ error: 'invalid-json' }, { status: 400 })
    }

    const parsed = chatRequestSchema.safeParse(rawBody)
    if (!parsed.success) {
      return Response.json({ error: 'invalid-messages' }, { status: 400 })
    }

    const { messages } = parsed.data
    // Locale: explicit request field first, then the persisted UI locale cookie.
    const cookieLocale = (await cookies()).get(localeCookieName)?.value
    const locale = parsed.data.locale ?? (isLocale(cookieLocale) ? cookieLocale : defaultLocale)

    // The context sources enforce access through the Payload user record.
    const payload = await getPayloadClient()
    const { user } = await payload.auth({ headers: request.headers })
    if (!user) throw new UnauthorizedError()

    // Convert validated text messages into AI SDK UI messages.
    const uiMessages: UIMessage[] = messages.map((message: ChatMessage) => ({
      id: message.id ?? crypto.randomUUID(),
      role: message.role,
      parts: message.parts,
    }))

    const prepared = await prepareContext(
      assistantChatProfile(locale),
      { user, locale },
      {
        messages: uiMessages,
      },
    )

    // Report the model that answered each step (no secrets).
    const selectedModels: ChatMessageMetadata['models'] = []
    const model = await getAiModel({
      // Tools are only offered when prepareContext built them, so the router
      // only tries candidates that can actually call them.
      ...(prepared.tools ? { requirements: { tools: true } } : {}),
      onCandidateSelected: (selection) => {
        const last = selectedModels[selectedModels.length - 1]
        if (!last || last.provider !== selection.provider || last.modelId !== selection.modelId) {
          selectedModels.push(selection)
        }
      },
    })

    const result = streamText({
      model,
      system: prepared.instructions,
      messages: prepared.messages,
      ...(prepared.tools ? { tools: prepared.tools } : {}),
      stopWhen: prepared.stopWhen,
      ...(prepared.prepareStep ? { prepareStep: prepared.prepareStep } : {}),
      maxOutputTokens: prepared.maxOutputTokens,
      abortSignal: request.signal,
    })

    return result.toUIMessageStreamResponse({
      messageMetadata: ({ part }): ChatMessageMetadata | undefined => {
        if (part.type === 'start') {
          return { sources: prepared.sources.map(toDocumentRef) }
        }
        if (part.type === 'finish' && selectedModels.length > 0) {
          return { models: selectedModels }
        }
        return undefined
      },
    })
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return Response.json({ error: 'unauthorized' }, { status: 401 })
    }
    if (error instanceof ForbiddenError) {
      return Response.json({ error: 'forbidden' }, { status: 403 })
    }
    if (error instanceof AiNotConfiguredError || error instanceof ConfigurationError) {
      return Response.json({ error: 'ai-not-configured', message: error.message }, { status: 503 })
    }
    if (error instanceof AiUnavailableError) {
      return Response.json({ error: 'ai-unavailable', message: error.message }, { status: 503 })
    }
    console.error('[chat] unexpected error:', error)
    return Response.json({ error: 'internal-error' }, { status: 500 })
  }
}
