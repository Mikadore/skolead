import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { performance } from 'node:perf_hooks'

interface TestAssertion {
  fullName: string
  duration?: number | null
  status: string
}

interface TestFileResult {
  name: string
  startTime: number
  endTime: number
  assertionResults: TestAssertion[]
}

interface VitestJsonReport {
  numFailedTests: number
  numPassedTests: number
  numPendingTests: number
  numTotalTests: number
  testResults: TestFileResult[]
}

function formatDuration(milliseconds: number): string {
  return `${(milliseconds / 1000).toFixed(2)}s`
}

function relativeTestPath(path: string): string {
  return path.replace(`${process.cwd()}/`, '').replaceAll('\\', '/')
}

function printReport(report: VitestJsonReport): void {
  const fileTimings = report.testResults.map((file) => ({
    name: relativeTestPath(file.name),
    duration: file.endTime - file.startTime,
  }))
  const assertions = report.testResults.flatMap((file) => file.assertionResults)
  const assertionTime = assertions.reduce((total, test) => total + (test.duration ?? 0), 0)
  const suiteTime = fileTimings.reduce((total, file) => total + file.duration, 0)

  console.log(
    `\n[test-profile] tests: ${report.numPassedTests} passed, ${report.numFailedTests} failed, ${report.numPendingTests} skipped (${report.numTotalTests} total)`,
  )
  console.log(`[test-profile] summed test-file elapsed time: ${formatDuration(suiteTime)}`)
  console.log(`[test-profile] summed assertion time: ${formatDuration(assertionTime)}`)

  const slowFiles = fileTimings.sort((left, right) => right.duration - left.duration).slice(0, 5)

  const slowTests = report.testResults
    .flatMap((file) =>
      file.assertionResults
        .filter((test) => typeof test.duration === 'number')
        .map((test) => ({
          name: `${relativeTestPath(file.name)} › ${test.fullName}`,
          duration: test.duration ?? 0,
          status: test.status,
        })),
    )
    .sort((left, right) => right.duration - left.duration)
    .slice(0, 5)

  console.log('\n[test-profile] slowest test files (elapsed)')
  for (const file of slowFiles) {
    console.log(`[test-profile] ${formatDuration(file.duration)}  ${file.name}`)
  }

  console.log('\n[test-profile] slowest individual tests')
  for (const test of slowTests) {
    console.log(`[test-profile] ${formatDuration(test.duration)}  [${test.status}] ${test.name}`)
  }
}

async function main(): Promise<void> {
  const tempDir = await mkdtemp(join(tmpdir(), 'skolead-api-profile-'))
  const reportPath = join(tempDir, `vitest-${randomUUID()}.json`)
  const startedAt = performance.now()
  const command = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm'

  console.log('[test-profile] running the API suite with Vitest JSON timing enabled')
  const exitCode = await new Promise<number>((resolve, reject) => {
    const child = spawn(
      command,
      ['exec', 'vitest', 'run', '--reporter=json', `--outputFile=${reportPath}`],
      {
        env: { ...process.env, TEST_PROFILE: '1' },
        stdio: 'inherit',
      },
    )

    child.once('error', reject)
    child.once('exit', (code, signal) => {
      if (code !== null) resolve(code)
      else reject(new Error(`Vitest exited from signal ${signal ?? 'unknown'}`))
    })
  }).finally(async () => {
    console.log(`[test-profile] total wall time: ${formatDuration(performance.now() - startedAt)}`)
  })

  try {
    const report = JSON.parse(await readFile(reportPath, 'utf8')) as VitestJsonReport
    printReport(report)
  } catch (error) {
    console.error(`[test-profile] could not read Vitest timing report: ${String(error)}`)
  } finally {
    await rm(tempDir, { recursive: true, force: true })
  }

  process.exitCode = exitCode
}

await main()
