/**
 * Seeds the knowledge base from the Markdown files in src/content/knowledge-base.
 * Called by scripts/seed.ts; see the README in that folder for the file layout.
 *
 * Idempotent: topics, articles and media are matched by slug or file name and
 * created only when missing. With `refresh`, existing topics and articles are
 * overwritten from the files (admin edits to them are lost); media files are
 * never replaced.
 */
import { existsSync } from 'node:fs'
import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import type { Payload } from 'payload'
import { z } from 'zod'

import type { Locale } from '@/i18n/config'
import { articleContentTypeSchema, slugSchema } from '@/schemas/knowledge-base'

export const CONTENT_DIR = path.resolve(process.cwd(), 'src/content/knowledge-base')
const MEDIA_DIR = path.join(CONTENT_DIR, 'media')

const localizedText = z.object({ en: z.string().min(1), cs: z.string().min(1).optional() })
const localizedList = z.object({
  en: z.array(z.string().min(1)).default([]),
  cs: z.array(z.string().min(1)).optional(),
})
const mediaFileName = z.string().regex(/^[a-z0-9-]+\.(webp|png|jpg|mp4|webm)$/)

const articleManifestSchema = z.object({
  slug: slugSchema,
  title: localizedText,
  summary: localizedText.optional(),
  contentType: articleContentTypeSchema,
  source: z.string().optional(),
  video: mediaFileName.optional(),
  keywords: localizedList.optional(),
  questions: localizedList.optional(),
  tool: z.object({ url: z.string().min(1), access: localizedText.optional() }).optional(),
  links: z.array(z.object({ label: localizedText, url: z.string().min(1) })).optional(),
})

const topicManifestSchema = z.object({
  slug: slugSchema,
  legacyTitle: z.string().optional(),
  order: z.number().int(),
  title: localizedText,
  description: localizedText.optional(),
  articles: z.array(articleManifestSchema).min(1),
})

type TopicManifest = z.infer<typeof topicManifestSchema>
type ArticleManifest = z.infer<typeof articleManifestSchema>

export interface SeedKnowledgeBaseOptions {
  /** Overwrite existing topics and articles from the files. */
  refresh?: boolean
  log?: (message: string) => void
}

async function loadTopics(): Promise<TopicManifest[]> {
  const entries = await readdir(CONTENT_DIR, { withFileTypes: true })
  const topics: TopicManifest[] = []
  for (const entry of entries) {
    const manifestPath = path.join(CONTENT_DIR, entry.name, 'topic.json')
    if (!entry.isDirectory() || !existsSync(manifestPath)) continue
    const parsed = topicManifestSchema.safeParse(JSON.parse(await readFile(manifestPath, 'utf8')))
    if (!parsed.success) {
      throw new Error(`Invalid ${manifestPath}: ${z.prettifyError(parsed.error)}`)
    }
    topics.push(parsed.data)
  }
  return topics.sort((a, b) => a.order - b.order)
}

/** Reads `<slug>.<locale>.md`; only English is required. */
async function readBody(topicSlug: string, articleSlug: string, locale: Locale) {
  const file = path.join(CONTENT_DIR, topicSlug, `${articleSlug}.${locale}.md`)
  if (!existsSync(file)) {
    if (locale === 'en') throw new Error(`Missing article body ${file}`)
    return undefined
  }
  return readFile(file, 'utf8')
}

function createMediaStore(payload: Payload, log: (message: string) => void) {
  const ids = new Map<string, { id: number; url: string }>()

  return async function ensureMedia(fileName: string, alt: string) {
    const known = ids.get(fileName)
    if (known) return known

    const filePath = path.join(MEDIA_DIR, fileName)
    if (!existsSync(filePath)) throw new Error(`Missing media file ${filePath}`)

    const existing = await payload.find({
      collection: 'media',
      where: { filename: { equals: fileName } },
      limit: 1,
      overrideAccess: true,
    })
    const doc =
      existing.docs[0] ??
      (await payload.create({
        collection: 'media',
        data: { alt },
        filePath,
        locale: 'en',
        overrideAccess: true,
      }))
    if (!existing.docs[0]) log(`[seed] uploaded media ${doc.filename}`)

    // Payload renames a file whose name is taken; link the stored name.
    const stored = { id: doc.id, url: `/content/${doc.filename ?? fileName}` }
    ids.set(fileName, stored)
    return stored
  }
}

/** Uploads every `![alt](media/<file>)` image and points it at /content/<file>. */
async function resolveImages(
  body: string,
  ensureMedia: ReturnType<typeof createMediaStore>,
): Promise<string> {
  const pattern = /!\[([^\]]*)\]\(media\/([^)\s]+)\)/g
  let result = body
  for (const [match, alt, fileName] of body.matchAll(pattern)) {
    const media = await ensureMedia(fileName, alt || fileName)
    result = result.replace(match, `![${alt}](${media.url})`)
  }
  return result
}

function pick<T>(value: { en: T; cs?: T } | undefined, locale: Locale): T | undefined {
  if (!value) return undefined
  return locale === 'en' ? value.en : value.cs
}

async function upsertTopic(
  payload: Payload,
  topic: TopicManifest,
  refresh: boolean,
  log: (message: string) => void,
): Promise<number> {
  const existing = await payload.find({
    collection: 'knowledge-topics',
    where: { slug: { equals: topic.slug } },
    limit: 1,
    overrideAccess: true,
  })
  const byTitle = existing.docs[0]
    ? undefined
    : await payload.find({
        collection: 'knowledge-topics',
        locale: 'en',
        where: { title: { equals: topic.legacyTitle ?? topic.title.en } },
        limit: 1,
        overrideAccess: true,
      })
  const found = existing.docs[0] ?? byTitle?.docs[0]
  if (found && !refresh) {
    if (!found.slug) {
      await payload.update({
        collection: 'knowledge-topics',
        id: found.id,
        data: { slug: topic.slug },
        locale: 'en',
        overrideAccess: true,
      })
    }
    return found.id
  }

  const data = (locale: Locale) => ({
    slug: topic.slug,
    order: topic.order,
    title: pick(topic.title, locale) ?? topic.title.en,
    description: pick(topic.description, locale),
  })

  const id = found
    ? (
        await payload.update({
          collection: 'knowledge-topics',
          id: found.id,
          data: data('en'),
          locale: 'en',
          overrideAccess: true,
        })
      ).id
    : (
        await payload.create({
          collection: 'knowledge-topics',
          data: data('en'),
          locale: 'en',
          overrideAccess: true,
        })
      ).id
  await payload.update({
    collection: 'knowledge-topics',
    id,
    data: data('cs'),
    locale: 'cs',
    overrideAccess: true,
  })
  log(`[seed] ${found ? 'refreshed' : 'created'} topic ${topic.slug}`)
  return id
}

async function upsertArticle(
  payload: Payload,
  topic: TopicManifest,
  topicId: number,
  article: ArticleManifest,
  order: number,
  ensureMedia: ReturnType<typeof createMediaStore>,
  refresh: boolean,
  log: (message: string) => void,
): Promise<void> {
  const existing = await payload.find({
    collection: 'articles',
    where: { slug: { equals: article.slug } },
    limit: 1,
    overrideAccess: true,
  })
  const byTitle = existing.docs[0]
    ? undefined
    : await payload.find({
        collection: 'articles',
        locale: 'en',
        where: { title: { equals: article.title.en } },
        limit: 1,
        overrideAccess: true,
      })
  const found = existing.docs[0] ?? byTitle?.docs[0]

  const video = article.video
    ? await ensureMedia(article.video, pick(article.title, 'en') ?? article.slug)
    : undefined

  const data = async (locale: Locale) => {
    // `body` is required in every locale, so a missing Czech file reuses English.
    const body =
      (await readBody(topic.slug, article.slug, locale)) ??
      (await readBody(topic.slug, article.slug, 'en'))
    return {
      slug: article.slug,
      topic: topicId,
      order,
      contentType: article.contentType,
      source: article.source,
      title: pick(article.title, locale) ?? article.title.en,
      summary: pick(article.summary, locale),
      body: await resolveImages(body ?? '', ensureMedia),
      video: video?.id,
      keywords: pick(article.keywords, locale),
      questions: pick(article.questions, locale),
      tool: article.tool
        ? { url: article.tool.url, access: pick(article.tool.access, locale) }
        : undefined,
      links: article.links?.map((link) => ({
        label: pick(link.label, locale) ?? link.label.en,
        url: link.url,
      })),
    }
  }

  if (found && !refresh) {
    for (const locale of ['en', 'cs'] as const) {
      const localized = await data(locale)
      await payload.update({
        collection: 'articles',
        id: found.id,
        data: {
          slug: article.slug,
          contentType: article.contentType,
          source: article.source,
          ...(found.keywords?.length ? {} : { keywords: localized.keywords }),
          ...(article.questions ? { questions: localized.questions } : {}),
          ...(article.tool ? { tool: localized.tool } : {}),
          ...(video ? { video: video.id } : {}),
        },
        locale,
        overrideAccess: true,
      })
    }
    log(`[seed] updated metadata for article ${article.slug}`)
    return
  }

  const english = await data('en')
  const id = found
    ? (
        await payload.update({
          collection: 'articles',
          id: found.id,
          data: english,
          locale: 'en',
          overrideAccess: true,
        })
      ).id
    : (
        await payload.create({
          collection: 'articles',
          data: english,
          locale: 'en',
          overrideAccess: true,
        })
      ).id
  await payload.update({
    collection: 'articles',
    id,
    data: await data('cs'),
    locale: 'cs',
    overrideAccess: true,
  })
  log(`[seed] ${found ? 'refreshed' : 'created'} article ${article.slug}`)
}

export async function seedKnowledgeBase(
  payload: Payload,
  { refresh = false, log = console.log }: SeedKnowledgeBaseOptions = {},
): Promise<void> {
  const topics = await loadTopics()
  const ensureMedia = createMediaStore(payload, log)

  for (const topic of topics) {
    const topicId = await upsertTopic(payload, topic, refresh, log)
    for (const [index, article] of topic.articles.entries()) {
      await upsertArticle(payload, topic, topicId, article, index + 1, ensureMedia, refresh, log)
    }
  }
  log(`[seed] knowledge base: ${topics.length} topics checked`)
}
