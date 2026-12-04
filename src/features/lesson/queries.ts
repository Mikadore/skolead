import type { Locale } from '@/i18n/config'
import type { User } from '@/payload-types'
import { slugSchema } from '@/schemas/knowledge-base'
import { getPayloadClient } from '@/server/payload'

import { toLesson } from './model'
import type { Lesson } from './types'

/** `idOrSlug` is a lesson slug or its numeric id. */
export async function getLesson(
  idOrSlug: string,
  locale: Locale,
  user: User,
): Promise<Lesson | null> {
  if (!slugSchema.safeParse(idOrSlug).success) return null
  const payload = await getPayloadClient()
  const byId = /^\d{1,9}$/.test(idOrSlug)
  const { docs } = await payload.find({
    collection: 'lessons',
    where: byId
      ? { or: [{ slug: { equals: idOrSlug } }, { id: { equals: Number(idOrSlug) } }] }
      : { slug: { equals: idOrSlug } },
    locale,
    depth: 1,
    limit: 1,
    overrideAccess: false,
    user,
  })
  return docs[0] ? toLesson(docs[0]) : null
}
