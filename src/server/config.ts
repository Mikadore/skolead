import { z } from 'zod'

/**
 * Centralized, runtime-validated application configuration.
 *
 * Environment variables are the only deployment-specific source. Application
 * code never reads `process.env` directly; it imports `loadConfig()` (or the
 * narrow loaders below) instead.
 *
 * Lifecycle rules:
 * - `loadConfig()` validates configuration required for ordinary operation
 *   (app environment, base URL, database URL, Payload secret). It is called
 *   by runtime entry points (Payload config, tRPC context, route handlers,
 *   seed script).
 * - During a Next.js production build (`NEXT_PHASE=phase-production-build`)
 *   required values may be build placeholders, so `next build` never needs
 *   real secrets or database connectivity. The runtime process re-validates
 *   everything when it actually starts.
 * - AI configuration is only validated by `getAiConfig()` when the AI
 *   subsystem is invoked, so missing AI credentials never break startup.
 * - Demo credentials are only validated by `loadDemoAuthConfig()` inside the
 *   seed script.
 */

/* ------------------------------------------------------------------ */
/* Environment helpers                                                 */
/* ------------------------------------------------------------------ */

/** Treat empty environment variables as absent. */
const envString = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  z.string().optional(),
)

const envUrl = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  z.url().optional(),
)

const truthyValues = new Set(['true', '1', 'yes', 'on'])
const falsyValues = new Set(['false', '0', 'no', 'off'])

/**
 * Explicit boolean parsing for environment variables. The string "false" is
 * truthy in JavaScript, so naive coercion is not allowed here.
 */
const envBoolean = (fallback: boolean) =>
  z.preprocess(
    (value) => {
      if (value === undefined) return undefined
      if (typeof value !== 'string') return value
      const normalized = value.trim().toLowerCase()
      if (normalized === '') return undefined
      if (truthyValues.has(normalized)) return true
      if (falsyValues.has(normalized)) return false
      return value // invalid; rejected by the schema below
    },
    z
      .union([z.boolean(), z.enum([...truthyValues, ...falsyValues])])
      .optional()
      .transform((value) => (typeof value === 'boolean' ? value : fallback)),
  )

const postgresUrl = z.string().refine(
  (value) => {
    try {
      const url = new URL(value)
      return url.protocol === 'postgresql:' || url.protocol === 'postgres:'
    } catch {
      return false
    }
  },
  { message: 'Must be a PostgreSQL connection URL (postgres:// or postgresql://)' },
)

/* ------------------------------------------------------------------ */
/* Configuration groups                                                */
/* ------------------------------------------------------------------ */

export const appConfigSchema = z.object({
  /** Follows NODE_ENV per Next.js conventions; defaults to "development". */
  environment: z
    .enum(['development', 'test', 'production'])
    .optional()
    .transform((value) => value ?? 'development'),
  /** Public origin of the deployment, e.g. "https://app.example.com". */
  baseUrl: envUrl.pipe(z.url().default('http://localhost:3000')),
})

export const databaseConfigSchema = z.object({
  /** PostgreSQL connection URL. The only required infrastructure setting. */
  url: envString.pipe(postgresUrl.describe('DATABASE_URL')),
})

export const payloadConfigSchema = z.object({
  /** Secret used to sign Payload authentication tokens. At least 32 chars. */
  secret: envString.pipe(z.string().min(32).describe('PAYLOAD_SECRET')),
})

/* ------------------------------------------------------------------ */
/* AI configuration                                                    */
/* ------------------------------------------------------------------ */

/**
 * AI is enabled automatically when at least one provider credential is
 * configured, unless `AI_ENABLED` explicitly says otherwise:
 *
 * - `AI_ENABLED=false` turns AI off completely (the only hard off switch).
 * - `AI_ENABLED=true` forces AI on even without credentials (useful for the
 *   OpenAI-compatible mock or a local server without an API key).
 * - unset: automatic - on when any provider credential is present.
 *
 * Missing credentials only disable their own provider; they never prevent
 * application startup. Every model ID can be overridden per provider.
 */

export interface AiOpenAiCompatibleConfig {
  /** Optional API key; local servers often run without one. */
  apiKey?: string
  /** Base URL such as http://localhost:1234/v1. */
  baseUrl?: string
  /** Model identifier as used by the server. */
  model?: string
  /** Legacy `AI_PROVIDER` value ("openai" or "openai-compatible"). */
  legacyProvider?: 'openai' | 'openai-compatible'
}

export interface AiProviderConfig {
  apiKey?: string
  /** Model identifier override for this provider. */
  model?: string
}

export const aiConfigSchema = z.object({
  /** "auto" (unset), or the explicit AI_ENABLED value. */
  enabledSetting: z.enum(['auto', 'on', 'off']),
  gemini: z.object({
    apiKey: envString.pipe(z.string().min(1).optional()),
    model: envString.pipe(z.string().min(1).optional()),
  }),
  groq: z.object({
    apiKey: envString.pipe(z.string().min(1).optional()),
    model: envString.pipe(z.string().min(1).optional()),
  }),
  openrouter: z.object({
    apiKey: envString.pipe(z.string().min(1).optional()),
    model: envString.pipe(z.string().min(1).optional()),
  }),
  /** Existing OpenAI-compatible provider (local inference, mock server). */
  openaiCompatible: z.object({
    apiKey: envString.pipe(z.string().min(1).optional()),
    baseUrl: envUrl,
    model: envString.pipe(z.string().min(1).optional()),
    legacyProvider: z.enum(['openai', 'openai-compatible']).optional(),
  }),
})

export type AiConfig = z.infer<typeof aiConfigSchema>

/** True when at least one provider has usable connection settings. */
export function hasAnyAiCredentials(config: AiConfig): boolean {
  return Boolean(
    config.gemini.apiKey ||
    config.groq.apiKey ||
    config.openrouter.apiKey ||
    config.openaiCompatible.baseUrl,
  )
}

/** Resolves the AI_ENABLED setting: explicit on/off, or "auto" when unset. */
export function getAiEnabledSetting(): 'auto' | 'on' | 'off' {
  const raw = process.env.AI_ENABLED?.trim().toLowerCase()
  if (raw === undefined || raw === '') return 'auto'
  if (truthyValues.has(raw)) return 'on'
  if (falsyValues.has(raw)) return 'off'
  return 'auto'
}

/** AI is on unless AI_ENABLED=false, or (when unset) no credentials exist. */
export function isAiEnabled(config: AiConfig): boolean {
  const setting = config.enabledSetting
  if (setting === 'off') return false
  if (setting === 'on') return true
  return hasAnyAiCredentials(config)
}

export const demoAuthConfigSchema = z.discriminatedUnion('enabled', [
  z.object({
    enabled: z.literal(false),
  }),
  z.object({
    enabled: z.literal(true),
    user: z.object({
      email: z.email(),
      password: z.string().min(8, 'Password must be at least 8 characters'),
    }),
    admin: z.object({
      email: z.email(),
      password: z.string().min(8, 'Password must be at least 8 characters'),
    }),
  }),
])

export type DemoAuthConfig = z.infer<typeof demoAuthConfigSchema>

export interface AppConfig {
  app: z.infer<typeof appConfigSchema>
  database: z.infer<typeof databaseConfigSchema>
  payload: z.infer<typeof payloadConfigSchema>
  /** Whether AI is enabled (AI_ENABLED or automatic from credentials). */
  aiEnabled: boolean
}

/* ------------------------------------------------------------------ */
/* Loading                                                             */
/* ------------------------------------------------------------------ */

export class ConfigurationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ConfigurationError'
  }
}

/**
 * Maps semantic configuration paths to the environment variables behind them,
 * per configuration group (paths are relative to each group's schema).
 */
const runtimeEnvVarByPath: Record<string, string> = {
  'app.environment': 'NODE_ENV',
  'app.baseUrl': 'APP_URL',
  'database.url': 'DATABASE_URL',
  'payload.secret': 'PAYLOAD_SECRET',
}

const aiEnvVarByPath: Record<string, string> = {
  enabledSetting: 'AI_ENABLED',
  'gemini.apiKey': 'GEMINI_API_KEY',
  'gemini.model': 'GEMINI_MODEL',
  'groq.apiKey': 'GROQ_API_KEY',
  'groq.model': 'GROQ_MODEL',
  'openrouter.apiKey': 'OPENROUTER_API_KEY',
  'openrouter.model': 'OPENROUTER_MODEL',
  'openaiCompatible.legacyProvider': 'AI_PROVIDER',
  'openaiCompatible.apiKey': 'AI_API_KEY',
  'openaiCompatible.baseUrl': 'AI_BASE_URL',
  'openaiCompatible.model': 'AI_MODEL',
}

const demoEnvVarByPath: Record<string, string> = {
  enabled: 'DEMO_ACCOUNTS_ENABLED',
  'user.email': 'DEMO_USER_EMAIL',
  'user.password': 'DEMO_USER_PASSWORD',
  'admin.email': 'DEMO_ADMIN_EMAIL',
  'admin.password': 'DEMO_ADMIN_PASSWORD',
}

function formatIssues(
  prefix: string,
  issues: z.core.$ZodIssue[],
  envVarByPath: Record<string, string>,
): string {
  const lines = issues.map((issue) => {
    const path = issue.path.join('.')
    const envVar = path in envVarByPath ? ` (environment variable ${envVarByPath[path]})` : ''
    return `  - ${path || '(root)'}${envVar}: ${issue.message}`
  })
  return [prefix, ...lines].join('\n')
}

/** Next.js sets this during `next build`; builds must not need real secrets. */
export function isNextBuildPhase(): boolean {
  return process.env.NEXT_PHASE === 'phase-production-build'
}

const buildPlaceholderDatabaseUrl =
  'postgresql://placeholder:placeholder@localhost:5432/placeholder'
const buildPlaceholderPayloadSecret = 'build-placeholder-secret-change-me-before-running-0000000'

function resolveRuntimeEnv(): Record<string, string | undefined> {
  if (!isNextBuildPhase()) return process.env
  // Placeholder values keep the production build hermetic: no database or
  // secrets are required to compile the application. The real runtime process
  // (next start / next dev / seed script) validates strictly.
  return {
    ...process.env,
    DATABASE_URL: buildPlaceholderDatabaseUrl,
    PAYLOAD_SECRET: buildPlaceholderPayloadSecret,
  }
}

function parseRuntimeConfig(env: Record<string, string | undefined>): AppConfig {
  let ai: AiConfig
  try {
    ai = parseAiConfig(env)
  } catch {
    // Invalid AI configuration never blocks application startup; the AI
    // subsystem reports it as unconfigured/unavailable instead.
    ai = aiConfigSchema.parse({
      enabledSetting: 'off',
      gemini: {},
      groq: {},
      openrouter: {},
      openaiCompatible: {},
    })
  }

  const parsed = z
    .object({
      app: appConfigSchema,
      database: databaseConfigSchema,
      payload: payloadConfigSchema,
    })
    .safeParse({
      app: { environment: env.NODE_ENV, baseUrl: env.APP_URL },
      database: { url: env.DATABASE_URL },
      payload: { secret: env.PAYLOAD_SECRET },
    })

  if (!parsed.success) {
    throw new ConfigurationError(
      formatIssues('Invalid application configuration:', parsed.error.issues, runtimeEnvVarByPath),
    )
  }

  return { ...parsed.data, aiEnabled: isAiEnabled(ai) }
}

let cachedRuntimeConfig: AppConfig | null = null

/** Validated configuration required for ordinary operation. Cached per process. */
export function loadConfig(): AppConfig {
  cachedRuntimeConfig ??= parseRuntimeConfig(resolveRuntimeEnv())
  return cachedRuntimeConfig
}

function parseAiConfig(env: Record<string, string | undefined>): AiConfig {
  const parsed = aiConfigSchema.safeParse({
    enabledSetting: getAiEnabledSetting(),
    gemini: { apiKey: env.GEMINI_API_KEY, model: env.GEMINI_MODEL },
    groq: { apiKey: env.GROQ_API_KEY, model: env.GROQ_MODEL },
    openrouter: { apiKey: env.OPENROUTER_API_KEY, model: env.OPENROUTER_MODEL },
    openaiCompatible: {
      legacyProvider: env.AI_PROVIDER,
      apiKey: env.AI_API_KEY,
      baseUrl: env.AI_BASE_URL,
      model: env.AI_MODEL,
    },
  })

  if (!parsed.success) {
    throw new ConfigurationError(
      formatIssues('Invalid AI configuration:', parsed.error.issues, aiEnvVarByPath),
    )
  }

  return parsed.data
}

/**
 * Validated AI configuration. Called only when the AI subsystem is enabled or
 * invoked, so optional AI credentials never prevent normal startup.
 */
export function getAiConfig(): AiConfig {
  cachedAiConfig ??= parseAiConfig(process.env)
  return cachedAiConfig
}

let cachedAiConfig: AiConfig | null = null

/**
 * Non-throwing AI availability check for UI gating: true when AI is enabled
 * and at least one provider (such as the test mock) is configured.
 */
export function isAiConfigured(): boolean {
  try {
    return isAiEnabled(getAiConfig())
  } catch {
    return false
  }
}

/**
 * Demo credentials. Called only by the seed script; ordinary operation and
 * production deployments never validate them.
 */
export function loadDemoAuthConfig(): DemoAuthConfig {
  const parsed = demoAuthConfigSchema.safeParse({
    enabled: envBoolean(true).parse(process.env.DEMO_ACCOUNTS_ENABLED),
    user: { email: process.env.DEMO_USER_EMAIL, password: process.env.DEMO_USER_PASSWORD },
    admin: { email: process.env.DEMO_ADMIN_EMAIL, password: process.env.DEMO_ADMIN_PASSWORD },
  })

  if (!parsed.success) {
    throw new ConfigurationError(
      formatIssues('Invalid demo account configuration:', parsed.error.issues, demoEnvVarByPath),
    )
  }

  return parsed.data
}
