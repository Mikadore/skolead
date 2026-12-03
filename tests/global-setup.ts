import { execFileSync } from 'node:child_process'

import { baseUrl, keepStack } from './api/support/env'

/**
 * Global setup for the API tests (Vitest) and the browser tests (Playwright).
 *
 * Every run gets a fresh, ephemeral application stack: the production image
 * built from the current source, the mock AI and a PostgreSQL database that
 * lives in memory (see compose.test-stack.yaml). The stack is a separate
 * Compose project, so the tests never touch the development or production
 * databases. Setup removes any leftover test stack, builds and starts a new
 * one, applies migrations, seeds the demo accounts and waits until
 * `/api/health` reports the database reachable. The returned teardown removes
 * the stack again unless `TEST_KEEP_STACK=1`.
 */

const composeFiles = ['compose.prod.yaml', 'compose.test.yaml', 'compose.test-stack.yaml']
const timeoutMs = 120_000

function compose(...args: string[]): void {
  execFileSync('docker', ['compose', ...composeFiles.flatMap((file) => ['-f', file]), ...args], {
    stdio: 'inherit',
  })
}

function removeStack(): void {
  compose('down', '--volumes', '--remove-orphans')
}

async function waitForApplication(): Promise<void> {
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
    `The test stack at ${baseUrl} did not report a reachable database within ${timeoutMs / 1000} seconds (${lastFailure}).\n` +
      'Inspect it with: docker compose -f compose.prod.yaml -f compose.test.yaml -f compose.test-stack.yaml logs app',
  )
}

export default async function startTestStack(): Promise<() => void> {
  removeStack()
  // app and migrate share one local runner tag, so build it only once.
  compose('build', 'app', 'mock-ai')
  compose('up', '-d', '--wait', 'db')
  compose('run', '--rm', '--no-deps', 'migrate')
  compose(
    'run',
    '--rm',
    '--no-deps',
    '-e',
    'DEMO_ACCOUNTS_ENABLED=true',
    'migrate',
    'pnpm',
    'db:seed',
  )
  compose('up', '-d', 'app', 'mock-ai')
  await waitForApplication()

  return () => {
    if (!keepStack) removeStack()
  }
}
