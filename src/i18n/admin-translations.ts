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
      ai: {
        title: 'AI status',
        available: 'AI is available',
        noOperational: 'No AI provider is currently operational',
        disabled: 'AI is disabled (AI_ENABLED=false)',
        noCandidates: 'No AI providers are configured.',
        order: '#',
        candidate: 'Candidate',
        health: 'Health',
        latency: 'Latency',
        lastChecked: 'Last checked',
        lastFailure: 'Last failure',
        credentials: 'Credentials',
        configured: 'Configured',
        notConfigured: 'Not configured',
        never: 'Never',
        recheckAll: 'Recheck all',
        recheck: 'Recheck',
        enable: 'Enable',
        disable: 'Disable',
        moveUp: 'Up',
        moveDown: 'Down',
        saving: 'Saving…',
        failed: 'The AI overview could not be loaded.',
      },
    },
  },
  cs: {
    custom: {
      backToSite: 'Zpět na web',
      ai: {
        title: 'Stav AI',
        available: 'AI je dostupné',
        noOperational: 'Aktuálně není dostupný žádný poskytovatel AI',
        disabled: 'AI je vypnuto (AI_ENABLED=false)',
        noCandidates: 'Není nakonfigurován žádný poskytovatel AI.',
        order: '#',
        candidate: 'Kandidát',
        health: 'Stav',
        latency: 'Latence',
        lastChecked: 'Poslední kontrola',
        lastFailure: 'Poslední chyba',
        credentials: 'Přihlašovací údaje',
        configured: 'Nakonfigurováno',
        notConfigured: 'Nenakonfigurováno',
        never: 'Nikdy',
        recheckAll: 'Zkontrolovat vše',
        recheck: 'Zkontrolovat',
        enable: 'Zapnout',
        disable: 'Vypnout',
        moveUp: 'Nahoru',
        moveDown: 'Dolů',
        saving: 'Ukládání…',
        failed: 'Přehled AI se nepodařilo načíst.',
      },
    },
  },
}

export type AdminTranslations = typeof adminTranslations.en
export type AdminTranslationKeys = NestedKeysStripped<AdminTranslations>
