import { sql } from 'drizzle-orm'

import { getPayloadClient } from '@/server/payload'

/**
 * Liveness and readiness probe: GET /api/health
 *
 * Always answers 200 while the process is alive so container health checks
 * do not flap during transient database issues; the response body reports
 * database reachability explicitly.
 */

export async function GET(): Promise<Response> {
  let database: 'reachable' | 'unreachable' = 'unreachable'
  try {
    const payload = await getPayloadClient()
    await payload.db.drizzle.execute(sql`select 1`)
    database = 'reachable'
  } catch (error) {
    console.error('[health] database check failed:', error)
  }

  return Response.json({
    status: 'ok',
    database,
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  })
}

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
