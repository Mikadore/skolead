import { z } from 'zod'

import { localeSchema } from '@/i18n/config'
import { createTRPCRouter, protectedProcedure, publicProcedure } from '../init'

const localeTimeSchema = z.object({ locale: localeSchema })

/**
 * Example procedures demonstrating the available procedure kinds and
 * validated locale input. Replace these with real feature routers.
 */
export const demoRouter = createTRPCRouter({
  /** Available to any authenticated user. */
  secured: protectedProcedure.query(({ ctx }) => ({
    message: `Hello, ${ctx.user.name ?? ctx.user.email}`,
    role: ctx.user.role,
  })),

  /** Public procedure with Zod-validated locale input.
   * Locale lives in the procedure input so TanStack Query caches per-locale
   * responses separately, and so future localized Payload queries can
   * forward it to the Local API. */
  locale: publicProcedure.input(localeTimeSchema).query(({ input }) => {
    const now = new Date()
    const formattedDate = new Intl.DateTimeFormat(input.locale, {
      dateStyle: 'long',
      timeStyle: 'short',
    }).format(now)
    return {
      locale: input.locale,
      timestamp: now.toISOString(),
      formattedDate,
    }
  }),
})
