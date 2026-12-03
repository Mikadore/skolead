import type { Locale } from './config'

// Typed message keys and locale for next-intl. English catalog is the
// structural source of truth; keep cs.json key-compatible with en.json.
declare module 'next-intl' {
  interface AppConfig {
    Messages: typeof import('../messages/en.json')
    Locale: Locale
  }
}
