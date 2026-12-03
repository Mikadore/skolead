/**
 * Health and liveness. Long-lived tests: `/api/health` and the tRPC health
 * router are part of the application contract, not scaffold.
 */
import { describe, expect, it } from 'vitest'

import { session } from './support/session'
import { trpc } from './support/trpc'

describe('GET /api/health', () => {
  it('answers 200 with the database reachable and a numeric uptime', async () => {
    const response = await session().request('/api/health')

    expect(response.status).toBe(200)
    const body = (await response.json()) as {
      status?: string
      database?: string
      uptimeSeconds?: unknown
      timestamp?: string
    }
    expect(body.status).toBe('ok')
    expect(body.database).toBe('reachable')
    expect(typeof body.uptimeSeconds).toBe('number')
    expect(Number.isFinite(body.uptimeSeconds)).toBe(true)
    expect(typeof body.timestamp).toBe('string')
  })
})

describe('tRPC health.ping', () => {
  it('is public and answers ok', async () => {
    const client = trpc(session())
    const result = await client.health.ping.query()

    expect(result.ok).toBe(true)
    expect(typeof result.timestamp).toBe('string')
  })
})
