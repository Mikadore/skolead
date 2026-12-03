import { z } from 'zod'

/**
 * Single source of truth for supported locales.
 *
 * Shared by next-intl (UI translations), Payload localization (content),
 * tRPC input validation and AI language selection. Every place that needs
 * the locale list must import from here instead of redefining it.
 */

export const locales = ['en', 'cs'] as const

export const localeSchema = z.enum(locales)

export type Locale = z.infer<typeof localeSchema>

export const defaultLocale: Locale = 'en'

/** Human readable labels, used by the language switcher and Payload admin. */
export const localeLabels: Record<Locale, string> = {
  en: 'English',
  cs: 'Čeština',
}

/** Name of the cookie that persists the learner's language choice. */
export const localeCookieName = 'NEXT_LOCALE'

export function isLocale(value: unknown): value is Locale {
  return localeSchema.safeParse(value).success
}
