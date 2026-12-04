/**
 * Idempotent demo seed script.
 *
 * Creates the two demo accounts (ordinary user + administrator) using the
 * credentials from the demo configuration, then the demo knowledge base from
 * src/content/knowledge-base. Run with: `pnpm db:seed`.
 * `pnpm db:seed --refresh-knowledge-base` also overwrites existing seeded
 * topics and articles from the files.
 * Lessons are seeded from src/content/lessons; `--refresh-lessons` overwrites them.
 *
 * Behavior:
 * - Refuses to run when DEMO_ACCOUNTS_ENABLED is false.
 * - Creates users only when they do not exist yet.
 * - Never resets existing passwords on repeated runs.
 * - Re-aligns the role if an existing account drifted.
 *
 * Demo accounts are never created automatically by the application; this
 * script is explicit and is intended for development and demo deployments.
 */
import 'dotenv/config'

import { getPayloadClient } from '@/server/payload'
import { loadDemoAuthConfig, ConfigurationError } from '@/server/config'
import type { Role } from '@/server/auth'
import { seedKnowledgeBase } from '@/features/knowledge-base/seed'
import { seedLessons } from '@/features/lesson/seed'

async function seedUser(email: string, password: string, role: Role, name: string): Promise<void> {
  const payload = await getPayloadClient()

  const existing = await payload.find({
    collection: 'users',
    where: { email: { equals: email } },
    limit: 1,
    overrideAccess: true,
  })

  if (existing.totalDocs > 0) {
    const user = existing.docs[0]
    if (user.role !== role) {
      await payload.update({
        collection: 'users',
        id: user.id,
        data: { role },
        overrideAccess: true,
      })
      console.log(`[seed] role corrected for ${email} -> ${role}`)
    } else {
      console.log(`[seed] ${email} already exists; credentials left untouched`)
    }
    return
  }

  await payload.create({
    collection: 'users',
    data: { email, password, role, name },
    overrideAccess: true,
  })
  console.log(`[seed] created ${email} (${role})`)
}

async function main(): Promise<void> {
  let demo
  try {
    demo = loadDemoAuthConfig()
  } catch (error) {
    if (error instanceof ConfigurationError) {
      console.error(`[seed] ${error.message}`)
      console.error('[seed] Fix the demo account variables in .env and try again.')
      process.exit(1)
    }
    throw error
  }

  if (!demo.enabled) {
    console.error('[seed] Demo accounts are disabled (DEMO_ACCOUNTS_ENABLED=false). Nothing to do.')
    process.exit(1)
  }

  await seedUser(demo.admin.email, demo.admin.password, 'admin', 'Demo Admin')
  await seedUser(demo.user.email, demo.user.password, 'user', 'Demo User')
  await seedKnowledgeBase(await getPayloadClient(), {
    refresh: process.argv.includes('--refresh-knowledge-base'),
  })

  await seedLessons(await getPayloadClient(), {
    refresh: process.argv.includes('--refresh-lessons'),
  })

  console.log('[seed] done')
  process.exit(0)
}

main().catch((error) => {
  console.error('[seed] failed:', error)
  process.exit(1)
})
