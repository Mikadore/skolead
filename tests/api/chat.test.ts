/**
 * POST /api/chat contract (long-lived tests).
 *
 * The endpoint is scaffold, but its contract is not: authentication first,
 * then body size limits (Content-Length header and streamed bytes, so a
 * chunked or multibyte body cannot sneak past), then JSON parsing, then the
 * `chatRequestSchema` validation. Limits are imported from `@/schemas/chat`
 * instead of copied. The streaming path only runs when `ai.status` reports
 * the mock AI, so the suite passes on stacks without AI and never calls a
 * real (paid) provider.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { MAX_CHAT_BODY_BYTES, MAX_CHAT_MESSAGES, MAX_CHAT_TEXT_LENGTH } from '@/schemas/chat'

import {
  cleanupDisposableUsers,
  createDisposableUser,
  type DisposableUser,
} from './support/disposable-user'
import { demoAccounts } from './support/env'
import { rawRequest } from './support/http1'
import { session, type Session } from './support/session'
import { trpc } from './support/trpc'

// Determined once per file: streaming is only exercised against the mock AI.
const aiStatus = await trpc(session()).ai.status.query()
const mockAiEnabled = aiStatus.enabled && aiStatus.model === 'mock-model'
const streamingSkipReason =
  'Streaming tests only run when ai.status reports the mock AI (enabled with model "mock-model"); a real provider is never called.'

let admin: Session
let disposable: DisposableUser

beforeAll(async () => {
  admin = session()
  await admin.login(demoAccounts.admin.email, demoAccounts.admin.password)
  disposable = await createDisposableUser(admin, { name: 'Chat test user' })
})

afterAll(async () => {
  await cleanupDisposableUsers()
  await admin.logout().catch(() => undefined)
})

/** A schema-valid chat request body with the given text in every message. */
function chatBody(text: string, messageCount = 1, locale?: string): string {
  return JSON.stringify({
    messages: Array.from({ length: messageCount }, () => ({
      role: 'user' as const,
      parts: [{ type: 'text' as const, text }],
    })),
    ...(locale === undefined ? {} : { locale }),
  })
}

describe('authentication and body handling', () => {
  it('answers 401 for anonymous requests', async () => {
    const response = await session().request('/api/chat', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: chatBody('Hello'),
    })

    expect(response.status).toBe(401)
    expect(((await response.json()) as { error?: string }).error).toBe('unauthorized')
  })

  it('rejects before reading the body: an oversized anonymous chunked body still gets 401, not 413', async () => {
    const response = await rawRequest({
      method: 'POST',
      path: '/api/chat',
      headers: { 'content-type': 'application/json' },
      bodyChunks: chunkBody(chatBody('x'.repeat(6_600), 10), 8),
      chunkDelayMs: 25,
      contentLength: 'chunked',
    })

    expect(response.status).toBe(401)
  })

  it('answers 413 when Content-Length is over the limit', async () => {
    const response = await rawRequest({
      method: 'POST',
      path: '/api/chat',
      headers: { 'content-type': 'application/json' },
      bodyChunks: [chatBody('Hello')],
      contentLength: MAX_CHAT_BODY_BYTES + 1,
      cookie: `payload-token=${disposable.session.cookieValue('payload-token') ?? ''}`,
    })

    expect(response.status).toBe(413)
    expect(JSON.parse(response.body)).toMatchObject({ error: 'payload-too-large' })
  })

  it('answers 413 for a chunked body streamed over the limit', async () => {
    const body = chatBody('x'.repeat(6_600), 10)
    expect(Buffer.byteLength(body)).toBeGreaterThan(MAX_CHAT_BODY_BYTES)
    const response = await rawRequest({
      method: 'POST',
      path: '/api/chat',
      headers: { 'content-type': 'application/json' },
      bodyChunks: chunkBody(body, 8),
      chunkDelayMs: 25,
      contentLength: 'chunked',
      cookie: `payload-token=${disposable.session.cookieValue('payload-token') ?? ''}`,
    })

    expect(response.status).toBe(413)
    expect(JSON.parse(response.body)).toMatchObject({ error: 'payload-too-large' })
  })

  it('answers 413 for a multibyte body under the character count but over the byte limit', async () => {
    // 'ž' is 2 bytes in UTF-8: 6 × 5500 chars = 33 000 characters - well under
    // MAX_CHAT_BODY_BYTES read as characters - but ~66 400 bytes, over the
    // byte limit. Bodies stay just over the limit: the server cancels the
    // request stream mid-upload, and a large overage races the connection
    // teardown, which would turn the clean 413 into a client-side socket error.
    const body = chatBody('ž'.repeat(5_500), 6)
    expect(Buffer.byteLength(body)).toBeGreaterThan(MAX_CHAT_BODY_BYTES)
    expect(body.length).toBeLessThan(MAX_CHAT_BODY_BYTES)
    const response = await rawRequest({
      method: 'POST',
      path: '/api/chat',
      headers: { 'content-type': 'application/json' },
      bodyChunks: chunkBody(body, 8),
      chunkDelayMs: 25,
      contentLength: 'chunked',
      cookie: `payload-token=${disposable.session.cookieValue('payload-token') ?? ''}`,
    })

    expect(response.status).toBe(413)
    expect(JSON.parse(response.body)).toMatchObject({ error: 'payload-too-large' })
  })

  it('answers 400 invalid-json for a body that is not JSON', async () => {
    const response = await disposable.session.request('/api/chat', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: 'this is not json',
    })

    expect(response.status).toBe(400)
    expect(await response.json()).toMatchObject({ error: 'invalid-json' })
  })
})

describe('request schema violations', () => {
  async function expectInvalidMessages(payload: unknown): Promise<void> {
    const response = await disposable.session.request('/api/chat', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    })
    expect(response.status).toBe(400)
    expect(await response.json()).toMatchObject({ error: 'invalid-messages' })
  }

  it('rejects an empty message list', async () => {
    await expectInvalidMessages({ messages: [] })
  })

  it(`rejects more than ${MAX_CHAT_MESSAGES} messages`, async () => {
    await expectInvalidMessages({
      messages: Array.from({ length: MAX_CHAT_MESSAGES + 1 }, () => ({
        role: 'user',
        parts: [{ type: 'text', text: 'Hello' }],
      })),
    })
  })

  it(`rejects text longer than ${MAX_CHAT_TEXT_LENGTH} characters`, async () => {
    await expectInvalidMessages({
      messages: [
        { role: 'user', parts: [{ type: 'text', text: 'x'.repeat(MAX_CHAT_TEXT_LENGTH + 1) }] },
      ],
    })
  })

  it('rejects a system role', async () => {
    await expectInvalidMessages({
      messages: [{ role: 'system', parts: [{ type: 'text', text: 'Hello' }] }],
    })
  })

  it('rejects a non-text part', async () => {
    await expectInvalidMessages({
      messages: [{ role: 'user', parts: [{ type: 'image', image: 'not-really-an-image' }] }],
    })
  })

  it('rejects an invalid locale', async () => {
    await expectInvalidMessages({
      messages: [{ role: 'user', parts: [{ type: 'text', text: 'Hello' }] }],
      locale: 'fr',
    })
  })
})

describe('streaming with the mock AI', () => {
  it('streams the mock reply as an event stream', async ({ skip }) => {
    skip(!mockAiEnabled, streamingSkipReason)

    const response = await disposable.session.request('/api/chat', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: chatBody('Hello'),
    })

    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toContain('text/event-stream')
    expect(streamedText(await response.text())).toContain('Hello from the mock AI server!')
  })

  it('reports automatically retrieved knowledge base sources as message metadata', async ({
    skip,
  }) => {
    skip(!mockAiEnabled, streamingSkipReason)

    const response = await disposable.session.request('/api/chat', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: chatBody('How do I onboard a new hire on their first day?'),
    })

    expect(response.status).toBe(200)
    const sources = streamedMetadata(await response.text()).flatMap(
      (metadata) => (Array.isArray(metadata.sources) ? metadata.sources : []) as unknown[],
    )
    expect(sources.length).toBeGreaterThan(0)
    for (const source of sources) {
      expect(source).toMatchObject({
        sourceId: 'knowledge-base',
        title: expect.any(String),
      })
      expect(String((source as { url?: string }).url)).toContain('/knowledge-base/')
    }
  })

  it('reports the answering model as message metadata', async ({ skip }) => {
    skip(!mockAiEnabled, streamingSkipReason)

    const response = await disposable.session.request('/api/chat', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: chatBody('Hello'),
    })

    expect(response.status).toBe(200)
    const models = streamedMetadata(await response.text()).flatMap(
      (metadata) => (Array.isArray(metadata.models) ? metadata.models : []) as unknown[],
    )
    expect(models).toContainEqual({ provider: 'openai-compatible', modelId: 'mock-model' })
  })

  it('completes the searchKnowledge tool round trip with the mock', async ({ skip }) => {
    skip(!mockAiEnabled, streamingSkipReason)

    const response = await disposable.session.request('/api/chat', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: chatBody('MOCK-SEARCH onboarding'),
    })

    expect(response.status).toBe(200)
    const sse = await response.text()
    // The loop must end with an answer even though the first step was a tool call.
    expect(streamedText(sse)).toContain('Hello from the mock AI server!')
    const types = streamedTypes(sse)
    expect(types).toContain('tool-input-available')
    expect(types).toContain('tool-output-available')
  })

  it('accepts locale "cs" and assistant messages in the history', async ({ skip }) => {
    skip(!mockAiEnabled, streamingSkipReason)

    const response = await disposable.session.request('/api/chat', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        locale: 'cs',
        messages: [
          { role: 'user', parts: [{ type: 'text', text: 'Dobrý den' }] },
          { role: 'assistant', parts: [{ type: 'text', text: 'Dobrý den! Jak vám mohu pomoci?' }] },
          { role: 'user', parts: [{ type: 'text', text: 'Jak se máš?' }] },
        ],
      }),
    })

    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toContain('text/event-stream')
    expect(streamedText(await response.text())).toContain('Hello from the mock AI server!')
  })
})

/** Joins the `text-delta` events of a UI message stream (SSE) into plain text. */
function streamedText(sse: string): string {
  let text = ''
  for (const line of sse.split('\n')) {
    if (!line.startsWith('data: ')) continue
    try {
      const event = JSON.parse(line.slice('data: '.length)) as { type?: string; delta?: string }
      if (event.type === 'text-delta' && typeof event.delta === 'string') text += event.delta
    } catch {
      // Framing lines that are not JSON objects carry no text.
    }
  }
  return text
}

/** Chunk types of a UI message stream (SSE), in stream order. */
function streamedTypes(sse: string): string[] {
  const types: string[] = []
  for (const line of sse.split('\n')) {
    if (!line.startsWith('data: ')) continue
    try {
      const event = JSON.parse(line.slice('data: '.length)) as { type?: string }
      if (typeof event.type === 'string') types.push(event.type)
    } catch {
      // Framing lines that are not JSON objects carry no type.
    }
  }
  return types
}

/** Message metadata events of a UI message stream (SSE), in stream order. */
function streamedMetadata(sse: string): Array<Record<string, unknown>> {
  const metadata: Array<Record<string, unknown>> = []
  for (const line of sse.split('\n')) {
    if (!line.startsWith('data: ')) continue
    try {
      const event = JSON.parse(line.slice('data: '.length)) as {
        messageMetadata?: Record<string, unknown>
      }
      if (event.messageMetadata && typeof event.messageMetadata === 'object') {
        metadata.push(event.messageMetadata)
      }
    } catch {
      // Framing lines that are not JSON objects carry no metadata.
    }
  }
  return metadata
}

describe('with AI disabled', () => {
  it('answers 503 ai-not-configured for a valid authenticated request', async ({ skip }) => {
    skip(
      aiStatus.enabled,
      'AI is configured on this stack; the not-configured response only occurs with AI disabled.',
    )

    const response = await disposable.session.request('/api/chat', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: chatBody('Hello'),
    })

    expect(response.status).toBe(503)
    expect(await response.json()).toMatchObject({ error: 'ai-not-configured' })
  })
})

/** Splits a body into `pieceCount` roughly even byte chunks (multibyte-safe). */
function chunkBody(body: string, pieceCount: number): Uint8Array[] {
  const bytes = Buffer.from(body, 'utf8')
  const perPiece = Math.max(1, Math.ceil(bytes.byteLength / pieceCount))
  const pieces: Uint8Array[] = []
  for (let offset = 0; offset < bytes.byteLength; offset += perPiece) {
    pieces.push(bytes.subarray(offset, offset + perPiece))
  }
  return pieces
}
