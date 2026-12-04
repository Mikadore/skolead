import { execFileSync, spawn, spawnSync, type ChildProcess } from 'node:child_process'
import { closeSync, mkdirSync, openSync } from 'node:fs'
import path from 'node:path'

import { performance } from 'node:perf_hooks'

import {
  baseUrl,
  findFreePort,
  hostStack,
  keepStack,
  profileTestRun,
  reserveAppPort,
} from './api/support/env'

/**
 * Global setup for the API tests (Vitest) and the browser tests (Playwright).
 *
 * Every run gets a fresh, ephemeral application stack: the current application
 * build, the mock AI and a disposable in-memory PostgreSQL database. The stack
 * is a separate Compose project, so the tests never touch the development or
 * production databases. Setup removes any leftover test stack, builds and
 * starts a new one, applies migrations, seeds the demo accounts and waits
 * until `/api/health` reports the database reachable. The returned teardown
 * removes the stack again unless `TEST_KEEP_STACK=1`.
 *
 * Two modes, selected by `TEST_HOST_STACK` (see README "Testing"):
 *
 * - Default (Docker): everything runs in the Compose test project, with the
 *   production image built from the current source
 *   (compose.prod.yaml + compose.test.yaml + compose.test-stack.yaml).
 * - Host-native (`TEST_HOST_STACK=1`): Next.js and the mock AI run directly on
 *   the host; Docker only provides the disposable database. The extra
 *   compose.test-host.yaml override publishes it on the dedicated loopback
 *   port 5433, and the connection URL is always constructed from `POSTGRES_*`
 *   and that port - never from the development `DATABASE_URL`.
 */

const composeFiles = [
  'compose.prod.yaml',
  'compose.test.yaml',
  'compose.test-stack.yaml',
  ...(process.env.GITHUB_ACTIONS === 'true' ? ['compose.test-cache.yaml'] : []),
  // Host-native mode only: publishes the disposable database on the dedicated
  // loopback port 5433 for the host-side migrations, seed and application.
  ...(hostStack ? ['compose.test-host.yaml'] : []),
]

// Host-native mode: ports dedicated to the test stack. The database port is
// never 5432 (the development port). The app and mock AI bind to free ports;
// the app's port is recorded in TEST_APP_PORT (see tests/api/support/env.ts),
// the mock's is only wired into the app via AI_BASE_URL.
const hostDatabasePort = 5433
const stackLogDir = 'test-results'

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

async function waitForApplication(appUrl: string, logHint: string): Promise<void> {
  const deadline = Date.now() + timeoutMs
  let lastFailure = 'no response yet'

  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${appUrl}/api/health`)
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
    `The test stack at ${appUrl} did not report a reachable database within ${timeoutMs / 1000} seconds (${lastFailure}).\n` +
      logHint,
  )
}

// ------------------------------------------------------------------------------
// Default mode: everything in Docker.
// ------------------------------------------------------------------------------

async function startComposeStack(): Promise<() => void> {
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
  await profileAsyncPhase('wait for application health', () =>
    waitForApplication(
      baseUrl,
      'Inspect it with: docker compose -f compose.prod.yaml -f compose.test.yaml -f compose.test-stack.yaml logs app',
    ),
  )
  if (profileTestRun) {
    console.log(`[test-profile] setup total: ${(performance.now() - setupStartedAt).toFixed(0)}ms`)
  }

  return () => {
    if (!keepStack) profilePhase('teardown', removeStack)
  }
}

// ------------------------------------------------------------------------------
// Host-native mode (TEST_HOST_STACK=1): Next.js and the mock AI on the host,
// Docker only for the disposable database.
// ------------------------------------------------------------------------------

/**
 * Connection URL for the disposable test database, published by
 * compose.test-host.yaml. Always constructed from `POSTGRES_*` and the
 * dedicated test port, never read from `DATABASE_URL` (which points at the
 * development database in `.env`).
 */
function testDatabaseUrl(): string {
  const user = process.env.POSTGRES_USER
  const password = process.env.POSTGRES_PASSWORD
  const database = process.env.POSTGRES_DB
  if (!user || !password || !database) {
    throw new Error(
      'TEST_HOST_STACK=1 requires POSTGRES_USER, POSTGRES_PASSWORD and POSTGRES_DB in the environment (copy .env.example to .env).',
    )
  }
  return `postgresql://${encodeURIComponent(user)}:${encodeURIComponent(password)}@localhost:${hostDatabasePort}/${encodeURIComponent(database)}`
}

/**
 * Environment for every host process (build, migrations, seed, Next.js). It
 * mirrors the AI wiring of compose.test.yaml and forces the disposable test
 * database URL, so nothing spawned here can reach the development database.
 * Real provider credentials from the developer's environment are stripped:
 * the mock AI must be the only configured candidate.
 */
function hostProcessEnv(databaseUrl: string, mockPort: number, appUrl: string): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...process.env }
  for (const key of Object.keys(env)) {
    if (/^(GEMINI|GROQ|OPENROUTER)_(API_KEY|MODEL)$/.test(key)) delete env[key]
  }
  return {
    ...env,
    NEXT_TELEMETRY_DISABLED: '1',
    HUSKY: '0',
    NODE_ENV: 'production',
    DATABASE_URL: databaseUrl,
    APP_URL: appUrl,
    AI_ENABLED: 'true',
    AI_PROVIDER: 'openai-compatible',
    AI_BASE_URL: `http://127.0.0.1:${mockPort}/v1`,
    AI_MODEL: 'mock-model',
  }
}

function processGroupAlive(pid: number): boolean {
  try {
    process.kill(-pid, 0)
    return true
  } catch {
    return false
  }
}

function stopHostProcesses(children: ChildProcess[]): void {
  for (const child of children) {
    if (child.pid === undefined) continue
    try {
      process.kill(-child.pid, 'SIGTERM')
    } catch {
      // Already exited.
    }
  }
  // Brief grace period for a clean shutdown, then force.
  spawnSync('sleep', ['1'])
  for (const child of children) {
    if (child.pid !== undefined && processGroupAlive(child.pid)) {
      try {
        process.kill(-child.pid, 'SIGKILL')
      } catch {
        // Already exited.
      }
    }
  }
}

async function startHostStack(): Promise<() => void> {
  const setupStartedAt = performance.now()
  // The app binds to a free port (pinned by TEST_APP_PORT when the runner or
  // the user already chose one) and records it for the test workers; the mock
  // always gets a fresh free port, wired into the app via AI_BASE_URL.
  const appPort = Number(process.env.TEST_APP_PORT) || (await reserveAppPort())
  process.env.TEST_APP_PORT = String(appPort)
  const appUrl = `http://localhost:${appPort}`
  const mockPort = await findFreePort()
  const appEnv = hostProcessEnv(testDatabaseUrl(), mockPort, appUrl)
  const appLogPath = path.join(stackLogDir, 'stack-app.log')
  const mockLogPath = path.join(stackLogDir, 'stack-mock.log')

  const children: ChildProcess[] = []
  const logFiles: number[] = []
  const cleanup = (): void => {
    stopHostProcesses(children)
    for (const fd of logFiles) closeSync(fd)
    removeStack()
  }

  try {
    profilePhase('remove previous stack', removeStack)
    // Replaces the Docker image build: `next start` serves this build.
    profilePhase('build application', () =>
      execFileSync('pnpm', ['build'], { env: appEnv, stdio: 'inherit' }),
    )
    profilePhase('start database', () => compose('up', '-d', '--wait', 'db'))
    profilePhase('run migrations', () =>
      execFileSync('pnpm', ['db:migrate'], { env: appEnv, stdio: 'inherit' }),
    )
    profilePhase('seed demo accounts', () =>
      execFileSync('pnpm', ['db:seed'], {
        env: { ...appEnv, DEMO_ACCOUNTS_ENABLED: 'true' },
        stdio: 'inherit',
      }),
    )
    profilePhase('start mock AI and application', () => {
      mkdirSync(stackLogDir, { recursive: true })
      const mockLog = openSync(mockLogPath, 'a')
      const appLog = openSync(appLogPath, 'a')
      logFiles.push(mockLog, appLog)
      // detached: own process group, so teardown can stop the whole tree.
      children.push(
        spawn(process.execPath, ['tests/mock-ai/server.mjs'], {
          env: { ...appEnv, AI_MOCK_PORT: String(mockPort) },
          detached: true,
          stdio: ['ignore', mockLog, mockLog],
        }),
        spawn(
          process.execPath,
          [
            'node_modules/next/dist/bin/next',
            'start',
            '--hostname',
            '127.0.0.1',
            '--port',
            String(appPort),
          ],
          { env: appEnv, detached: true, stdio: ['ignore', appLog, appLog] },
        ),
      )
      for (const child of children) child.unref()
    })
    await profileAsyncPhase('wait for application health', () =>
      waitForApplication(
        appUrl,
        `Inspect ${appLogPath} and ${mockLogPath} for application and mock AI output.`,
      ),
    )
  } catch (error) {
    // Never leave half-started host processes or containers behind.
    cleanup()
    throw error
  }

  if (profileTestRun) {
    console.log(`[test-profile] setup total: ${(performance.now() - setupStartedAt).toFixed(0)}ms`)
  }

  return () => {
    if (!keepStack) profilePhase('teardown', cleanup)
  }
}

/**
 * Starts the ephemeral test stack in the mode selected by `TEST_HOST_STACK`
 * and returns the teardown that removes it again (unless `TEST_KEEP_STACK=1`).
 */
export default async function startTestStack(): Promise<() => void> {
  return hostStack ? startHostStack() : startComposeStack()
}
