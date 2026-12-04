import { readFile } from 'node:fs/promises'
import path from 'node:path'
import type { Payload } from 'payload'

type Localized = { en: string; cs: string }
type SeedArticle = {
  slug: string
  order: number
  title: Localized
  summary: Localized
  keywords?: { en: string[]; cs: string[] }
  links: { label: Localized; url: string }[]
}
type SeedTopic = {
  slug: string
  order: number
  title: Localized
  description: Localized
  articles: SeedArticle[]
}

const contentRoot = path.resolve(process.cwd(), 'src/features/knowledge-base/content')

async function findByEnglishTitle(
  payload: Payload,
  collection: 'knowledge-topics' | 'articles',
  title: string,
) {
  const result = await payload.find({
    collection,
    locale: 'en',
    limit: 1,
    overrideAccess: true,
    where: { title: { equals: title } },
  })
  return result.docs[0]
}

async function seedTopic(payload: Payload, topic: SeedTopic): Promise<number> {
  const existing = await findByEnglishTitle(payload, 'knowledge-topics', topic.title.en)
  const data = { title: topic.title.en, description: topic.description.en, order: topic.order }
  const saved = existing
    ? await payload.update({
        collection: 'knowledge-topics',
        id: existing.id,
        locale: 'en',
        data,
        overrideAccess: true,
      })
    : await payload.create({
        collection: 'knowledge-topics',
        locale: 'en',
        data,
        overrideAccess: true,
      })

  await payload.update({
    collection: 'knowledge-topics',
    id: saved.id,
    locale: 'cs',
    data: { title: topic.title.cs, description: topic.description.cs, order: topic.order },
    overrideAccess: true,
  })
  return Number(saved.id)
}

async function seedArticle(
  payload: Payload,
  topicId: number,
  topic: SeedTopic,
  article: SeedArticle,
): Promise<number> {
  const existing = await findByEnglishTitle(payload, 'articles', article.title.en)
  const englishBody = await readFile(
    path.join(contentRoot, topic.slug, `${article.slug}.en.md`),
    'utf8',
  )
  const czechBody = await readFile(
    path.join(contentRoot, topic.slug, `${article.slug}.cs.md`),
    'utf8',
  )
  const englishLinks = article.links.map((link) => ({ label: link.label.en, url: link.url }))
  const czechLinks = article.links.map((link) => ({ label: link.label.cs, url: link.url }))
  const data = {
    title: article.title.en,
    topic: topicId,
    order: article.order,
    summary: article.summary.en,
    keywords: article.keywords?.en ?? [],
    body: englishBody,
    links: englishLinks,
  }

  const saved = existing
    ? await payload.update({
        collection: 'articles',
        id: existing.id,
        locale: 'en',
        data,
        overrideAccess: true,
      })
    : await payload.create({
        collection: 'articles',
        locale: 'en',
        data,
        overrideAccess: true,
      })

  const czechData: Record<string, unknown> = {
    title: article.title.cs,
    summary: article.summary.cs,
    keywords: article.keywords?.cs ?? [],
    body: czechBody,
    links: czechLinks,
  }
  await payload.update({
    collection: 'articles',
    id: saved.id,
    locale: 'cs',
    data: czechData,
    overrideAccess: true,
  })
  return Number(saved.id)
}

export async function seedKnowledgeBase(payload: Payload): Promise<void> {
  const manifest = JSON.parse(await readFile(path.join(contentRoot, 'manifest.json'), 'utf8')) as {
    topics: SeedTopic[]
  }

  for (const topic of manifest.topics) {
    const topicId = await seedTopic(payload, topic)
    for (const article of topic.articles) {
      await seedArticle(payload, topicId, topic, article)
    }
    if (topic.slug === 'tools') {
      const overview = await findByEnglishTitle(payload, 'articles', topic.articles[0].title.en)
      if (overview) {
        const toolLinks = await Promise.all(
          topic.articles.slice(1).map(async (article) => {
            const toolArticle = await findByEnglishTitle(payload, 'articles', article.title.en)
            return toolArticle
              ? {
                  en: { label: article.title.en, url: `/knowledge-base/${toolArticle.id}` },
                  cs: { label: article.title.cs, url: `/knowledge-base/${toolArticle.id}` },
                }
              : null
          }),
        )
        const links = toolLinks.filter((link) => link !== null)
        await payload.update({
          collection: 'articles',
          id: overview.id,
          locale: 'en',
          data: {
            links: [
              ...topic.articles[0].links.map((link) => ({ label: link.label.en, url: link.url })),
              ...links.map((link) => link.en),
            ],
          },
          overrideAccess: true,
        })
        await payload.update({
          collection: 'articles',
          id: overview.id,
          locale: 'cs',
          data: {
            links: [
              ...topic.articles[0].links.map((link) => ({ label: link.label.cs, url: link.url })),
              ...links.map((link) => link.cs),
            ],
          },
          overrideAccess: true,
        })
      }
    }
    console.log(`[seed] knowledge topic "${topic.title.en}" (${topic.articles.length} articles)`)
  }
}
