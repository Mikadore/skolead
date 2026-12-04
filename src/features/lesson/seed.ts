/**
 * Seeds lessons from the JSON files in src/content/lessons. Called by
 * scripts/seed.ts; see the README in that folder for the format.
 *
 * Idempotent: lessons are matched by slug and created only when missing. With
 * `refresh`, existing lessons are overwritten from the files (admin edits are
 * lost); media files are never replaced.
 */
import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import type { Payload } from 'payload'
import { z } from 'zod'

import type { Locale } from '@/i18n/config'
import type { Lesson as LessonDoc } from '@/payload-types'
import { lessonFileSchema, type LessonFile } from '@/schemas/lesson'

const CONTENT_DIR = path.resolve(process.cwd(), 'src/content/lessons')

type Json = string | number | boolean | null | undefined | Json[] | { [key: string]: Json }

/**
 * Picks one language from every `{ en, cs }` pair. Rows take their ids from
 * `saved`, so writing the second language keeps the first.
 */
function localize(value: Json, locale: Locale, saved: unknown): Json {
  if (Array.isArray(value)) {
    return value.map((item, index) =>
      localize(item, locale, Array.isArray(saved) ? saved[index] : undefined),
    )
  }
  if (typeof value !== 'object' || value === null) return value
  if (typeof value.en === 'string' && typeof value.cs === 'string') return value[locale]

  const stored = (saved ?? {}) as Record<string, unknown>
  const result: { [key: string]: Json } = {}
  if (typeof stored.id === 'string') result.id = stored.id
  for (const [key, child] of Object.entries(value)) {
    result[key] = localize(child, locale, stored[key])
  }
  return result
}

/** Names a step's row in the admin; editors can change it there. */
function blockName(step: LessonFile['steps'][number]): string {
  if ('title' in step) return step.title.en
  if ('prompt' in step) return step.prompt.en
  if ('statement' in step) return step.statement.en
  return 'Recap'
}

/** Uploads missing media and replaces file names with media ids. */
async function resolveMedia(payload: Payload, lesson: LessonFile) {
  async function mediaId(fileName: string, alt: string): Promise<number> {
    const existing = await payload.find({
      collection: 'media',
      where: { filename: { equals: fileName } },
      limit: 1,
      overrideAccess: true,
    })
    if (existing.docs[0]) return existing.docs[0].id
    const created = await payload.create({
      collection: 'media',
      data: { alt },
      filePath: path.join(CONTENT_DIR, 'media', fileName),
      locale: 'en',
      overrideAccess: true,
    })
    return created.id
  }

  const steps = []
  for (const source of lesson.steps) {
    const step = { ...source, blockName: blockName(source) }
    if (step.blockType !== 'video') {
      steps.push(step)
      continue
    }
    steps.push({
      ...step,
      video: await mediaId(step.video, step.title.en),
      poster: step.poster ? await mediaId(step.poster, step.title.en) : undefined,
    })
  }
  return { ...lesson, steps }
}

export async function seedLessons(
  payload: Payload,
  {
    refresh = false,
    log = console.log,
  }: { refresh?: boolean; log?: (message: string) => void } = {},
): Promise<void> {
  const files = (await readdir(CONTENT_DIR)).filter((file) => file.endsWith('.json')).sort()

  for (const file of files) {
    const parsed = lessonFileSchema.safeParse(
      JSON.parse(await readFile(path.join(CONTENT_DIR, file), 'utf8')),
    )
    if (!parsed.success) throw new Error(`Invalid ${file}: ${z.prettifyError(parsed.error)}`)
    const { slug } = parsed.data

    const found = (
      await payload.find({
        collection: 'lessons',
        where: { slug: { equals: slug } },
        limit: 1,
        depth: 0,
        overrideAccess: true,
      })
    ).docs[0]
    if (found && !refresh) continue

    const lesson = (await resolveMedia(payload, parsed.data)) as unknown as Json
    // The file was validated above; Payload validates again on write.
    const data = (locale: Locale, saved?: LessonDoc) => {
      const result = localize(lesson, locale, saved) as unknown as LessonDoc
      // Media is stored for English only, so other languages follow it.
      if (locale !== 'en') {
        for (const step of result.steps) {
          if (step.blockType !== 'video') continue
          delete step.video
          delete step.poster
        }
      }
      return result
    }

    const english = found
      ? await payload.update({
          collection: 'lessons',
          id: found.id,
          data: data('en'),
          locale: 'en',
          depth: 0,
          overrideAccess: true,
        })
      : await payload.create({
          collection: 'lessons',
          data: data('en'),
          locale: 'en',
          depth: 0,
          overrideAccess: true,
        })
    await payload.update({
      collection: 'lessons',
      id: english.id,
      // The saved document's own id must not be part of the data.
      data: { ...data('cs', english), id: undefined },
      locale: 'cs',
      overrideAccess: true,
    })
    log(`[seed] ${found ? 'refreshed' : 'created'} lesson ${slug}`)
  }
  log(`[seed] lessons: ${files.length} checked`)
}
