import type {
  LanguageModelV4,
  LanguageModelV4CallOptions,
  LanguageModelV4GenerateResult,
  LanguageModelV4StreamPart,
  LanguageModelV4StreamResult,
} from '@ai-sdk/provider'
import type { LanguageModel } from 'ai'

import { AiNotConfiguredError, AiUnavailableError, recordFailure, describeError } from './errors'
import { getModelForCandidate } from './models'
import { applySuccess, isEligible } from './registry'
import { getAttemptOrder } from './routing'
import { candidateMeetsRequirements } from './capabilities'
import type { AiCandidateSelection, AiCandidateState, AiModelRequirements } from './types'

/**
 * Routed language model.
 *
 * Implements the AI SDK `LanguageModelV4` interface so every standard AI SDK
 * function (generateText, streamText, generateObject, Output.object, tool
 * calling, ...) automatically runs against the administrator-configured
 * provider order with fallback:
 *
 *   const result = await generateText({ model: await getAiModel(), prompt })
 *
 * - Disabled, unconfigured and cooled-down candidates are skipped (unchecked
 *   candidates stay eligible). Cooled-down candidates are tried as a last
 *   resort when nothing else is left.
 * - Candidates that do not meet the requirements (tool support, minimum
 *   per-request tokens) are skipped; pass requirements through `getAiModel`.
 * - Health state is updated after every attempt.
 * - Streaming falls back before the first content part is emitted; after
 *   that the active stream is never restarted.
 */

/** Content part types whose arrival means output has been emitted. */
const contentPartTypes = new Set([
  'text-start',
  'text-delta',
  'reasoning-start',
  'reasoning-delta',
  'tool-input-start',
  'tool-input-delta',
  'tool-call',
  'source',
  'file',
])

function isContentPart(part: LanguageModelV4StreamPart): boolean {
  return contentPartTypes.has(part.type)
}

/** Narrows the SDK's LanguageModel union to the V4 provider interface. */
function asV4(model: LanguageModel): LanguageModelV4 {
  if (typeof model === 'object' && model !== null && 'doGenerate' in model) {
    const candidate = model as unknown as LanguageModelV4
    if (candidate.specificationVersion === 'v4') return candidate
  }
  throw new Error('Provider returned an unsupported language model version')
}

async function orderedCandidates(requirements?: AiModelRequirements): Promise<AiCandidateState[]> {
  const order = await getAttemptOrder()
  const configured = order.filter((entry) => entry.candidate.credentialsConfigured)
  const meeting = configured.filter((entry) =>
    candidateMeetsRequirements(entry.candidate, requirements),
  )
  const eligible = meeting.filter(isEligible)
  // Last resort: when every candidate is cooling down, try them anyway
  // instead of failing without an attempt.
  return eligible.length > 0 ? eligible : meeting
}

class RoutedLanguageModel implements LanguageModelV4 {
  readonly specificationVersion = 'v4' as const
  readonly provider = 'skolead.routed'
  readonly modelId = 'auto'
  readonly supportedUrls: Record<string, RegExp[]> = {}

  constructor(
    private readonly options: {
      requirements?: AiModelRequirements
      onCandidateSelected?: (selection: AiCandidateSelection) => void
    } = {},
  ) {}

  async doGenerate(options: LanguageModelV4CallOptions): Promise<LanguageModelV4GenerateResult> {
    const candidates = await orderedCandidates(this.options.requirements)
    if (candidates.length === 0) {
      throw new AiNotConfiguredError('No AI provider is configured')
    }

    let lastError: unknown
    for (const candidate of candidates) {
      const startedAt = Date.now()
      try {
        const result = await asV4(getModelForCandidate(candidate.candidate)).doGenerate(options)
        applySuccess(candidate, Date.now() - startedAt)
        this.reportSelection(candidate)
        return result
      } catch (error) {
        lastError = error
        recordFailure(candidate, error)
      }
    }
    throw new AiUnavailableError(
      `All AI providers failed. Last failure: ${describeError(lastError)}`,
    )
  }

  async doStream(options: LanguageModelV4CallOptions): Promise<LanguageModelV4StreamResult> {
    const candidates = await orderedCandidates(this.options.requirements)
    if (candidates.length === 0) {
      throw new AiNotConfiguredError('No AI provider is configured')
    }

    let lastError: unknown
    for (const candidate of candidates) {
      const startedAt = Date.now()
      try {
        const underlying = asV4(getModelForCandidate(candidate.candidate))
        const { stream } = await underlying.doStream(options)
        const forwarded = await forwardUntilFirstContent(stream, candidate, startedAt)
        this.reportSelection(candidate)
        return { stream: forwarded }
      } catch (error) {
        lastError = error
        recordFailure(candidate, error)
      }
    }
    throw new AiUnavailableError(
      `All AI providers failed. Last failure: ${describeError(lastError)}`,
    )
  }

  /** Reports the chosen candidate for the current step (no secrets). */
  private reportSelection(candidate: AiCandidateState): void {
    this.options.onCandidateSelected?.({
      provider: candidate.candidate.provider,
      modelId: candidate.candidate.modelId,
    })
  }
}

/**
 * Consumes the provider stream until the first content part arrives.
 * - An error (thrown or emitted as an error part) before the first content
 *   part cancels the stream and throws, so the router can try the next
 *   candidate.
 * - After the first content part the rest of the stream is forwarded
 *   unchanged; failures can no longer be retried transparently.
 */
async function forwardUntilFirstContent(
  upstream: ReadableStream<LanguageModelV4StreamPart>,
  candidate: AiCandidateState,
  startedAt: number,
): Promise<ReadableStream<LanguageModelV4StreamPart>> {
  const reader = upstream.getReader()

  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) {
        throw new Error(`${candidate.candidate.displayName} returned an empty stream`)
      }
      if (value.type === 'error') {
        void reader.cancel()
        throw value.error instanceof Error
          ? value.error
          : new Error(`Provider stream error: ${String(value.error)}`)
      }
      if (isContentPart(value)) {
        applySuccess(candidate, Date.now() - startedAt)
        return forwardRest(reader, value)
      }
      // Non-content metadata parts (stream-start, response-metadata, ping,
      // raw) are dropped while the router is still deciding; the chosen
      // provider's own metadata follows the forwarded content parts.
    }
  } catch (error) {
    void reader.cancel()
    throw error
  }
}

function forwardRest(
  reader: ReadableStreamDefaultReader<LanguageModelV4StreamPart>,
  first: LanguageModelV4StreamPart,
): ReadableStream<LanguageModelV4StreamPart> {
  return new ReadableStream<LanguageModelV4StreamPart>({
    start(controller) {
      controller.enqueue(first)
    },
    async pull(controller) {
      let result: ReadableStreamReadResult<LanguageModelV4StreamPart>
      try {
        result = await reader.read()
      } catch (error) {
        controller.enqueue({ type: 'error', error } satisfies LanguageModelV4StreamPart)
        controller.close()
        return
      }
      if (result.done) {
        controller.close()
        return
      }
      controller.enqueue(result.value)
    },
    cancel() {
      void reader.cancel()
    },
  })
}

const globalForAiModel = globalThis as unknown as {
  __skoleadRoutedModel__?: LanguageModel
}

/** Optional per-request behaviour of `getAiModel`. */
export interface AiModelOptions {
  /** Skip candidates that cannot serve the request (tools, token caps). */
  requirements?: AiModelRequirements
  /** Called with the candidate chosen for each generation step (no secrets). */
  onCandidateSelected?: (selection: AiCandidateSelection) => void
}

/**
 * Shared server-side entry point for AI features:
 *
 *   const result = await generateText({ model: await getAiModel(), prompt: '...' })
 *
 * With requirements, only candidates that meet them are tried; the model
 * reports each step's chosen candidate through `onCandidateSelected`.
 *
 * Throws `AiNotConfiguredError` when AI is disabled or nothing is configured;
 * errors from exhausted candidates are `AiUnavailableError`.
 */
export async function getAiModel(options?: AiModelOptions): Promise<LanguageModel> {
  if (!options) {
    // Default routing is shared across requests; requirement-aware instances
    // are cheap wrappers and are created per call.
    globalForAiModel.__skoleadRoutedModel__ ??= new RoutedLanguageModel()
    return globalForAiModel.__skoleadRoutedModel__
  }
  return new RoutedLanguageModel(options)
}
