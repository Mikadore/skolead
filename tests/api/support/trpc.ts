import { createTRPCClient, httpLink, TRPCClientError, type TRPCClientErrorLike } from '@trpc/client'

import type { AppRouter } from '@/server/trpc/router'

import { baseUrl } from './env'
import type { Session } from './session'

/** Typed tRPC client bound to a session's cookies, hitting the running app. */
export function trpc(current: Session): ReturnType<typeof createTRPCClient<AppRouter>> {
  return createTRPCClient<AppRouter>({
    links: [
      httpLink({
        url: `${baseUrl}/api/trpc`,
        fetch: (input, init) => {
          const url =
            typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
          const headers: Record<string, string> = {}
          new Headers(init?.headers).forEach((value, key) => {
            headers[key] = value
          })
          return current.request(url, {
            method: init?.method ?? 'GET',
            headers,
            body: init?.body ?? undefined,
          })
        },
      }),
    ],
  })
}

/** Awaits a tRPC call expected to fail and returns its typed client error. */
export async function trpcError(call: Promise<unknown>): Promise<TRPCClientError<AppRouter>> {
  try {
    await call
  } catch (error) {
    if (error instanceof TRPCClientError) return error
    throw error
  }
  throw new Error('Expected the tRPC call to fail, but it succeeded')
}

/** Narrows a caught value to the typed client error for assertions. */
export function asTrpcError(error: unknown): TRPCClientErrorLike<AppRouter> {
  if (error instanceof TRPCClientError) return error
  throw error
}
