import type { NestedKeysStripped } from '@payloadcms/translations'

/**
 * Custom strings for the Payload admin interface. The admin is not wrapped in
 * next-intl, so its UI strings use Payload's own translation system instead
 * of `src/messages/*.json`. Keep both languages structurally identical.
 */
export const adminTranslations = {
  en: {
    custom: {
      backToSite: 'Back to site',
    },
  },
  cs: {
    custom: {
      backToSite: 'Zpět na web',
    },
  },
}

export type AdminTranslations = typeof adminTranslations.en
export type AdminTranslationKeys = NestedKeysStripped<AdminTranslations>
