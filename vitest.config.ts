import { defineConfig } from 'vitest/config'

/**
 * API tests run against a real, already-running application stack (Payload +
 * PostgreSQL + Next.js) over HTTP only. Nothing is mocked; see
 * tests/api/global-setup.ts for the readiness requirement.
 */
export default defineConfig({
  resolve: {
    // Vite's built-in tsconfig `paths` resolution (resolves the `@/*` alias).
    tsconfigPaths: true,
  },
  test: {
    include: ['tests/api/**/*.test.ts'],
    environment: 'node',
    // All files share one running application and database, so files must not
    // run in parallel with each other.
    fileParallelism: false,
    // Generous timeouts: in development mode Next.js compiles routes on first
    // request, which can take a while on a cold stack.
    testTimeout: 60_000,
    hookTimeout: 60_000,
    globalSetup: ['./tests/api/global-setup.ts'],
  },
})
