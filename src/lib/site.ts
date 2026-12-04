/**
 * Static, deployment-independent application metadata.
 *
 * This module is safe to import from client components and build-time files
 * (e.g. the PWA manifest). It must never contain secrets or read
 * `process.env` - deployment-specific settings belong to
 * `src/server/config.ts`.
 */

export const APP_NAME = 'Leadership Journey'

/** Brand shown by the logo images in public/brand. */
export const BRAND_NAME = 'ŠkoLead'

/** Fallback description used in metadata when no translation is loaded. */
export const APP_DEFAULT_DESCRIPTION = 'A bilingual, gamified leadership onboarding platform.'
