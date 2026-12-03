/**
 * Minimal OpenAI-compatible chat completions server for local development.
 *
 * Lets you exercise the AI streaming endpoint without external credentials:
 *
 *   pnpm ai:mock
 *   # .env
 *   AI_ENABLED=true
 *   AI_PROVIDER=openai-compatible
 *   AI_BASE_URL=http://localhost:8787/v1
 *   AI_MODEL=mock-model
 *
 * Responds to POST /v1/chat/completions with a short SSE stream.
 */
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'

const port = Number(process.env.AI_MOCK_PORT ?? 8787)

async function readBody(request: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = []
  for await (const chunk of request) {
    chunks.push(chunk as Buffer)
  }
  return Buffer.concat(chunks).toString('utf8')
}

async function handleChatCompletions(request: IncomingMessage, response: ServerResponse) {
  const body = await readBody(request)

  let reply = 'Hello from the mock AI server!'
  try {
    const parsed = JSON.parse(body) as { messages?: Array<{ role: string; content: string }> }
    let lastUserContent: string | undefined
    for (const message of parsed.messages ?? []) {
      if (message.role === 'user') lastUserContent = message.content
    }
    if (lastUserContent) {
      reply = `You said: "${lastUserContent}". Hello from the mock AI server!`
    }
  } catch {
    // Keep the default reply for malformed requests.
  }

  response.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
  })

  const chunks = reply.match(/.{1,24}/gs) ?? []
  for (const chunk of chunks) {
    const payload = {
      id: 'mock-1',
      object: 'chat.completion.chunk',
      choices: [{ index: 0, delta: { content: chunk }, finish_reason: null }],
    }
    response.write(`data: ${JSON.stringify(payload)}\n\n`)
    await new Promise((resolve) => setTimeout(resolve, 60))
  }

  const final = {
    id: 'mock-1',
    object: 'chat.completion.chunk',
    choices: [{ index: 0, delta: {}, finish_reason: 'stop' }],
  }
  response.write(`data: ${JSON.stringify(final)}\n\n`)
  response.write('data: [DONE]\n\n')
  response.end()
}

const server = createServer((request, response) => {
  if (request.method === 'POST' && request.url?.includes('/chat/completions')) {
    handleChatCompletions(request, response).catch((error) => {
      console.error('[mock-ai] handler error:', error)
      if (!response.headersSent) response.writeHead(500).end()
      else response.end()
    })
    return
  }
  response.writeHead(404, { 'Content-Type': 'application/json' })
  response.end(JSON.stringify({ error: 'not found' }))
})

server.listen(port, () => {
  console.log(`[mock-ai] listening on http://localhost:${port}/v1/chat/completions`)
})
