import { getPayload, type Payload } from 'payload'

import config from '@/payload.config'

/**
 * Server-side helper for obtaining the configured Payload instance.
 *
 * One instance per process shares one database connection pool. The promise
 * is cached on `globalThis` so Next.js hot reloads in development do not
 * open a new pool on every module re-evaluation.
 */

const globalForPayload = globalThis as unknown as {
  __payloadInstancePromise__?: Promise<Payload>
}

export function getPayloadClient(): Promise<Payload> {
  globalForPayload.__payloadInstancePromise__ ??= getPayload({ config })
  return globalForPayload.__payloadInstancePromise__
}
