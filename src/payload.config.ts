import { cs } from '@payloadcms/translations/languages/cs'
import { en } from '@payloadcms/translations/languages/en'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'node:path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'node:url'

import { locales, defaultLocale, localeLabels } from '@/i18n/config'
import { adminTranslations } from '@/i18n/admin-translations'
import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { KnowledgeTopics } from './collections/KnowledgeTopics'
import { Articles } from './collections/Articles'
import { Lessons } from './collections/Lessons'
import { AiRouting } from './globals/AiRouting'
import { loadConfig } from './server/config'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

// Validates the required runtime configuration (database URL, secret, app URL).
// During a production build, placeholder values keep this hermetic; see
// src/server/config.ts for the lifecycle rules.
const runtimeConfig = loadConfig()

export default buildConfig({
  serverURL: runtimeConfig.app.baseUrl,
  secret: runtimeConfig.payload.secret,
  telemetry: false,

  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
    components: {
      actions: ['/components/admin/admin-header-actions#AdminHeaderActions'],
      beforeDashboard: ['/components/admin/ai-status-overview#AiStatusOverview'],
    },
  },

  // Payload admin interface languages. Independent from the learner locale,
  // which is managed by next-intl. Kept in step with the content "Locale"
  // dropdown by src/components/admin/admin-header-actions.tsx.
  i18n: {
    supportedLanguages: { en, cs },
    fallbackLanguage: 'en',
    translations: adminTranslations,
  },

  // Content localization: editable multilingual content lives in localized
  // Payload fields. English is the default and untranslated fallback.
  localization: {
    locales: locales.map((code) => ({ code, label: localeLabels[code] })),
    defaultLocale,
    fallback: true,
  },

  collections: [Users, Media, KnowledgeTopics, Articles, Lessons],

  upload: {
    useTempFiles: true,
    limits: { fileSize: 100 * 1024 * 1024 },
  },

  globals: [AiRouting],

  editor: lexicalEditor(),

  db: postgresAdapter({
    pool: {
      connectionString: runtimeConfig.database.url,
    },
    // Explicit migrations are the authoritative schema workflow.
    // See README "Database migrations".
    push: false,
    migrationDir: path.resolve(dirname, 'migrations'),
  }),

  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
})
