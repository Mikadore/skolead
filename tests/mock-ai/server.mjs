/**
 * Test-only OpenAI-compatible chat completions server.
 *
 * It streams a fixed response so API tests never contact a real AI provider.
 * When a user message contains the MOCK-SEARCH trigger phrase, it instead
 * answers with one `searchKnowledge` tool call, and with text once a tool
 * result is present - exercising the full tool round trip through /api/chat.
 */
import { createServer } from 'node:http'

/** A user message containing this phrase makes the mock call a tool. */
const TOOL_TRIGGER = 'MOCK-SEARCH'
/** Query the mock searches for; matches the seeded knowledge base content. */
const TOOL_QUERY = 'onboarding'

const port = Number(process.env.AI_MOCK_PORT ?? 8787)

async function readBody(request) {
  const chunks = []
  for await (const chunk of request) {
    chunks.push(chunk)
  }
  return Buffer.concat(chunks).toString('utf8')
}

/** Last user message text, or null when there is none. */
function lastUserContent(messages) {
  for (let index = messages.length - 1; index >= 0; index--) {
    const message = messages[index]
    if (message.role !== 'user') continue
    if (typeof message.content === 'string') return message.content
    if (Array.isArray(message.content)) {
      return message.content
        .map((part) => (typeof part?.text === 'string' ? part.text : ''))
        .join(' ')
    }
  }
  return null
}

/** True when a message carries a tool result for our tool call. */
function hasToolResult(messages) {
  return messages.some(
    (message) =>
      message.role === 'tool' ||
      message.role === 'function' ||
      (Array.isArray(message.content) &&
        message.content.some((part) => part?.type === 'tool-result')),
  )
}

async function handleChatCompletions(request, response) {
  const body = await readBody(request)

  let reply = { kind: 'text', text: 'Hello from the mock AI server!' }
  try {
    const parsed = JSON.parse(body)
    const messages = parsed.messages ?? []
    const userContent = lastUserContent(messages)

    if (userContent?.includes(TOOL_TRIGGER) && !hasToolResult(messages)) {
      reply = {
        kind: 'tool-call',
        toolCallId: 'mock-tool-call-1',
        toolName: 'searchKnowledge',
        arguments: JSON.stringify({ query: TOOL_QUERY }),
      }
    } else if (hasToolResult(messages)) {
      reply = {
        kind: 'text',
        text: 'Found it in the knowledge base. Hello from the mock AI server!',
      }
    } else if (userContent) {
      reply = { kind: 'text', text: `You said: "${userContent}". Hello from the mock AI server!` }
    }
  } catch {
    // Keep the default reply for malformed requests.
  }

  response.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
  })

  if (reply.kind === 'tool-call') {
    const start = {
      id: 'mock-1',
      object: 'chat.completion.chunk',
      choices: [
        {
          index: 0,
          delta: {
            tool_calls: [
              {
                index: 0,
                id: reply.toolCallId,
                type: 'function',
                function: { name: reply.toolName, arguments: reply.arguments },
              },
            ],
          },
          finish_reason: null,
        },
      ],
    }
    response.write(`data: ${JSON.stringify(start)}\n\n`)
    await new Promise((resolve) => setTimeout(resolve, 60))
    const stop = {
      id: 'mock-1',
      object: 'chat.completion.chunk',
      choices: [{ index: 0, delta: {}, finish_reason: 'tool_calls' }],
    }
    response.write(`data: ${JSON.stringify(stop)}\n\n`)
  } else {
    for (const chunk of reply.text.match(/.{1,24}/gs) ?? []) {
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
  }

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
