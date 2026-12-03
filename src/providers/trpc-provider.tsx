'use client'

import { useState, type ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { createTRPCClient, httpBatchLink, TRPCClientError } from '@trpc/client'
import { createTRPCContext } from '@trpc/tanstack-react-query'
import type { AppRouter } from '@/server/trpc/router'

/**
 * Client-side tRPC + TanStack Query wiring.
 *
 * The browser talks to the same-origin /api/trpc endpoint. End-to-end types
 * are inferred from AppRouter; import it with `import type` only so server
 * code never enters the client bundle.
 *
 * Usage in client components:
 *   const trpc = useTRPC()
 *   const { data } = useQuery(trpc.health.ping.queryOptions())
 */

export const { TRPCProvider, useTRPC, useTRPCClient } = createTRPCContext<AppRouter>()

/**
 * Never retry 4xx responses (authentication/authorization/validation) -
 * the outcome will not change. Retry other failures once.
 */
function retryOnRetryableFailure<TError extends Error>(
  failureCount: number,
  error: TError,
): boolean {
  if (error instanceof TRPCClientError) {
    const httpStatus = error.data?.httpStatus
    if (typeof httpStatus === 'number' && httpStatus < 500) return false
  }
  return failureCount < 1
}

function makeQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Keep app data feeling fresh without refetch storms.
        staleTime: 30 * 1000,
        refetchOnWindowFocus: false,
        retry: retryOnRetryableFailure,
      },
    },
  })
}

let browserQueryClient: QueryClient | undefined

function getQueryClient(): QueryClient {
  if (typeof window === 'undefined') {
    // Server rendering: always a fresh client per request.
    return makeQueryClient()
  }
  browserQueryClient ??= makeQueryClient()
  return browserQueryClient
}

export function AppProviders({ children }: { children: ReactNode }) {
  const queryClient = getQueryClient()
  const [trpcClient] = useState(() =>
    createTRPCClient<AppRouter>({
      links: [
        httpBatchLink({
          url: '/api/trpc',
        }),
      ],
    }),
  )

  return (
    <QueryClientProvider client={queryClient}>
      <TRPCProvider queryClient={queryClient} trpcClient={trpcClient}>
        {children}
      </TRPCProvider>
      {process.env.NODE_ENV === 'development' ? <ReactQueryDevtools /> : null}
    </QueryClientProvider>
  )
}
