import { fetchRequestHandler } from '@trpc/server/adapters/fetch'

import { createTRPCContext } from '@/server/trpc/context'
import { appRouter } from '@/server/trpc/router'

/**
 * tRPC endpoint: /api/trpc/[trpc]
 *
 * The primary application-facing API, using the official Fetch adapter with
 * the Node.js runtime.
 */

const handler = (req: Request) =>
  fetchRequestHandler({
    endpoint: '/api/trpc',
    req,
    router: appRouter,
    createContext: () => createTRPCContext({ req }),
    onError: ({ path, error }) => {
      console.error(`[tRPC] failed on ${path ?? '<unknown>'}:`, error)
    },
  })

export { handler as GET, handler as POST }

export const runtime = 'nodejs'
