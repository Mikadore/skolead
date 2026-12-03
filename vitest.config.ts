import { defineConfig } from 'vitest/config'

/**
 * API tests run against a real application stack (Payload + PostgreSQL +
 * Next.js) over HTTP only. Nothing is mocked. tests/global-setup.ts starts a
 * fresh ephemeral stack with an in-memory database for every run and removes
 * it afterwards.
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
    // Generous timeouts for a freshly started stack.
    testTimeout: 60_000,
    hookTimeout: 60_000,
    globalSetup: ['./tests/global-setup.ts'],
  },
})
