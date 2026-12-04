import type { GlobalConfig } from 'payload'

/**
 * Persisted AI routing preferences (attempt order and enabled flags per
 * provider/model candidate), managed from the AI overview on the admin
 * dashboard. Health state is deliberately not persisted - it lives in
 * process memory.
 *
 * Detailed status information and configuration are administrator-only, so
 * all access is admin-only. Server-internal routing reads this global with
 * `overrideAccess: true`; a missing document means factory defaults.
 */
export const AiRouting: GlobalConfig = {
  slug: 'ai-routing',
  label: { en: 'AI Routing', cs: 'Směrování AI' },
  admin: {
    // Managed through the dashboard AI overview, not the globals list UI.
    hidden: () => true,
  },
  access: {
    read: ({ req: { user } }) => user?.role === 'admin',
    update: ({ req: { user } }) => user?.role === 'admin',
    readVersions: ({ req: { user } }) => user?.role === 'admin',
  },
  fields: [
    {
      name: 'candidates',
      type: 'json',
      label: { en: 'Candidates', cs: 'Kandidáti' },
      // Validated by the tRPC aiAdmin router on every write.
      validate: (value: unknown) => {
        if (value === null || value === undefined) return true
        if (!Array.isArray(value)) return 'Expected an array of candidates'
        for (const entry of value) {
          if (typeof entry !== 'object' || entry === null) return 'Invalid candidate entry'
          const candidate = entry as { id?: unknown; enabled?: unknown }
          if (typeof candidate.id !== 'string' || typeof candidate.enabled !== 'boolean') {
            return 'Each candidate needs an id and an enabled flag'
          }
        }
        return true
      },
    },
  ],
}
