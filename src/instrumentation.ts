/**
 * Next.js instrumentation: runs once per server process at startup.
 *
 * Kicks off a non-blocking AI health probe of every configured provider so
 * the admin overview has fresh status right away. Never blocks startup and
 * never runs during production builds or code generation.
 */
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return
  const { isNextBuildPhase } = await import('@/server/config')
  if (isNextBuildPhase()) return

  const { startupProbe } = await import('@/server/ai')
  startupProbe()
}
