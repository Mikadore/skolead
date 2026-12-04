import { execFileSync } from 'node:child_process'

import { performance } from 'node:perf_hooks'

import { baseUrl, keepStack, profileTestRun } from './api/support/env'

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

const composeFiles = [
  'compose.prod.yaml',
  'compose.test.yaml',
  'compose.test-stack.yaml',
  ...(process.env.GITHUB_ACTIONS === 'true' ? ['compose.test-cache.yaml'] : []),
]
const timeoutMs = 120_000

function profilePhase<T>(name: string, operation: () => T): T {
  const startedAt = performance.now()
  try {
    return operation()
  } finally {
    if (profileTestRun) {
      console.log(`[test-profile] setup ${name}: ${(performance.now() - startedAt).toFixed(0)}ms`)
    }
  }
}

async function profileAsyncPhase<T>(name: string, operation: () => Promise<T>): Promise<T> {
  const startedAt = performance.now()
  try {
    return await operation()
  } finally {
    if (profileTestRun) {
      console.log(`[test-profile] setup ${name}: ${(performance.now() - startedAt).toFixed(0)}ms`)
    }
  }
}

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
  const setupStartedAt = performance.now()
  profilePhase('remove previous stack', removeStack)
  // app and migrate share one local test-runner tag, so build it only once.
  profilePhase('build images', () => compose('build', 'app'))
  profilePhase('start database', () => compose('up', '-d', '--wait', 'db'))
  profilePhase('run migrations', () => compose('run', '--rm', '--no-deps', 'migrate'))
  profilePhase('seed demo accounts', () =>
    compose(
      'run',
      '--rm',
      '--no-deps',
      '-e',
      'DEMO_ACCOUNTS_ENABLED=true',
      'migrate',
      'pnpm',
      'db:seed',
    ),
  )
  profilePhase('start application and test mock', () => compose('up', '-d', 'app'))
  await profileAsyncPhase('wait for application health', waitForApplication)
  if (profileTestRun) {
    console.log(`[test-profile] setup total: ${(performance.now() - setupStartedAt).toFixed(0)}ms`)
  }

  return () => {
    if (!keepStack) profilePhase('teardown', removeStack)
  }
}
