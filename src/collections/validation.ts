import { slugSchema } from '@/schemas/knowledge-base'

const linkMessage = 'Use an http(s) URL or a site path beginning with one slash.'

/** Accepts an http(s) URL or a site path such as `/knowledge-base/tools`. */
export const validLinkUrl = (value: string | null | undefined): true | string => {
  if (!value) return true
  if (value.startsWith('/') && !value.startsWith('//')) return true
  if (!/^https?:\/\//i.test(value)) return linkMessage

  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:' || linkMessage
  } catch {
    return linkMessage
  }
}

/** Optional slug; when present it must match the shared slug format. */
export const validateSlug = (value: string | null | undefined): true | string => {
  if (!value) return true
  const result = slugSchema.safeParse(value)
  return result.success || (result.error.issues[0]?.message ?? 'Invalid slug.')
}
