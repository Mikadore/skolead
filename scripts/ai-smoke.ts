/**
 * AI subsystem smoke test.
 *
 * Verifies, without a database or running app:
 * 1. provider configuration and candidate list,
 * 2. real inference health probes of every configured provider,
 * 3. routed text generation with automatic fallback,
 * 4. routed streaming,
 * 5. routed structured output with a Zod schema,
 * 6. real tool-call support per candidate (OpenRouter allowlist entries that
 *    fail this check must be removed from the registry).
 *
 * Run with: pnpm ai:smoke   (reads .env; uses the mock when AI_BASE_URL
 * points at the local mock server and real providers otherwise)
 */
import 'dotenv/config'

import { generateText, Output, streamText, tool, isStepCount } from 'ai'
import { z } from 'zod'

import { getAiModel, getAiOverview, recheckAllCandidates } from '@/server/ai'
import { getModelForCandidate } from '@/server/ai/models'

const TOOL_CHECK_TIMEOUT_MS = 45_000

async function main(): Promise<void> {
  console.log('Probing configured providers...')
  await recheckAllCandidates()
  const overview = await getAiOverview()
  for (const candidate of overview.candidates) {
    const status = `${candidate.health}${candidate.latencyMs !== null ? ` (${candidate.latencyMs} ms)` : ''}`
    const reason = candidate.failureReason ? ` - ${candidate.failureReason}` : ''
    console.log(
      `  [${candidate.attemptOrder}] ${candidate.displayName} (${candidate.modelId}): ${status}${reason}`,
    )
  }
  if (!overview.available) {
    console.error('FAIL: AI is not available (no enabled, configured provider).')
    process.exit(1)
  }

  const model = await getAiModel()

  console.log('\n1. Routed generateText...')
  const text = await generateText({
    model,
    prompt: 'Reply with exactly: SMOKE-OK',
    maxOutputTokens: 1024,
  })
  console.log('  ->', JSON.stringify(text.text.trim().slice(0, 120)))

  console.log('\n2. Routed streamText...')
  const stream = streamText({
    model,
    prompt: 'Count from 1 to 5, digits only.',
    maxOutputTokens: 1024,
  })
  let streamed = ''
  for await (const delta of stream.textStream) streamed += delta
  console.log('  ->', JSON.stringify(streamed.trim().slice(0, 120)))

  console.log('\n3. Routed structured output...')
  const reply = await generateText({
    model,
    output: Output.object({ schema: z.object({ greeting: z.string(), language: z.string() }) }),
    prompt: 'Produce a friendly greeting in Czech with the language name.',
    maxOutputTokens: 1024,
  })
  console.log('  ->', JSON.stringify(reply.output ?? reply.text))

  console.log('\n4. Tool-call check per candidate...')
  const weatherTool = tool({
    description: 'Look up the current weather of a city.',
    inputSchema: z.object({ city: z.string() }),
    execute: async ({ city }) => `${city}: sunny, 21°C`,
  })
  let toolCapable = 0
  const checkable = overview.candidates.filter(
    (candidate) => candidate.credentialsConfigured && candidate.enabled,
  )
  for (const candidate of checkable) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), TOOL_CHECK_TIMEOUT_MS)
    try {
      const result = await generateText({
        model: getModelForCandidate({
          id: candidate.id,
          provider: candidate.provider,
          modelId: candidate.modelId,
          displayName: candidate.displayName,
          credentialsConfigured: true,
          contextWindow: 0,
          maxRequestTokens: 0,
          tools: true,
        }),
        prompt: 'Use the get_weather tool to look up the weather in Prague, then report it.',
        tools: { get_weather: weatherTool },
        stopWhen: isStepCount(3),
        maxOutputTokens: 1024,
        maxRetries: 0,
        abortSignal: controller.signal,
      })
      if (result.steps.some((step) => step.toolCalls.length > 0)) {
        toolCapable += 1
        console.log(`  [${candidate.attemptOrder}] ${candidate.displayName}: TOOL-OK`)
      } else {
        console.log(
          `  [${candidate.attemptOrder}] ${candidate.displayName}: TOOL-FAIL (no tool call)`,
        )
        if (candidate.provider === 'openrouter') {
          console.log(`    -> remove ${candidate.modelId} from OPENROUTER_FREE_ALLOWLIST`)
        }
      }
    } catch (error) {
      console.log(
        `  [${candidate.attemptOrder}] ${candidate.displayName}: TOOL-FAIL (${error instanceof Error ? error.message : error})`,
      )
      if (candidate.provider === 'openrouter') {
        console.log(`    -> remove ${candidate.modelId} from OPENROUTER_FREE_ALLOWLIST`)
      }
    } finally {
      clearTimeout(timer)
    }
  }
  console.log(`  ${toolCapable}/${checkable.length} candidates called the tool.`)

  const operational = overview.candidates.filter((c) => c.health === 'operational')
  console.log(`\nDone. ${operational.length}/${overview.candidates.length} candidates operational.`)
  // Exit explicitly: imported Payload modules keep timers alive.
  process.exit(0)
}

main().catch((error: unknown) => {
  console.error('FAIL:', error instanceof Error ? error.message : error)
  process.exit(1)
})
