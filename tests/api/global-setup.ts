import { baseUrl } from './support/env'

/**
 * Vitest global setup for the API tests.
 *
 * The tests exercise a real running application stack over HTTP; they never
 * start it themselves. This setup waits until the stack reports its database
 * as reachable, so a cold (still compiling) development server is tolerated,
 * and fails fast with actionable guidance when there is nothing to test
 * against.
 *
 * The base URL comes from `tests/api/support/env.ts`, so this setup and the
 * tests always target the same stack - including a `TEST_BASE_URL` that is
 * only set in `.env`.
 */

const timeoutMs = 120_000

export default async function waitForApplicationStack(): Promise<void> {
  const deadline = Date.now() + timeoutMs
  let lastFailure = 'no response yet'

  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${baseUrl}/api/health`)
      if (response.ok) {
        const body = (await response.json()) as { database?: string }
        if (body.database === 'reachable') return
        lastFailure = `/api/health reports database ${body.database ?? 'unknown'}`
      } else {
        lastFailure = `HTTP ${response.status} from /api/health`
      }
    } catch (error) {
      lastFailure = error instanceof Error ? error.message : String(error)
    }
    await new Promise((resolve) => setTimeout(resolve, 1_000))
  }

  throw new Error(
    `No application stack with a reachable database at ${baseUrl} within ${timeoutMs / 1000} seconds (${lastFailure}).\n` +
      'Start a stack first - see README "Testing > Starting a stack for tests" - ' +
      'or point TEST_BASE_URL at an already running instance.',
  )
}
