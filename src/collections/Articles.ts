import type { CollectionConfig } from 'payload'

import { isAdmin, isSignedIn } from './access'

const validLinkUrl = (value: string | null | undefined): true | string => {
  if (!value) return true
  if (value.startsWith('/') && !value.startsWith('//')) return true
  if (!/^https?:\/\//i.test(value)) {
    return 'Use an http(s) URL or a site path beginning with one slash.'
  }

  try {
    const url = new URL(value)
    return (
      url.protocol === 'http:' ||
      url.protocol === 'https:' ||
      'Use an http(s) URL or a site path beginning with one slash.'
    )
  } catch {
    return 'Use an http(s) URL or a site path beginning with one slash.'
  }
}

export const Articles: CollectionConfig = {
  slug: 'articles',
  labels: {
    singular: { en: 'Knowledge article', cs: 'Článek znalostní báze' },
    plural: { en: 'Knowledge articles', cs: 'Články znalostní báze' },
  },
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'topic', 'order', 'updatedAt'] },
  access: {
    read: isSignedIn,
    create: isAdmin,
    update: isAdmin,
    delete: isAdmin,
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      localized: true,
      required: true,
      label: { en: 'Title', cs: 'Název' },
    },
    {
      name: 'topic',
      type: 'relationship',
      relationTo: 'knowledge-topics',
      required: true,
      label: { en: 'Topic', cs: 'Téma' },
    },
    { name: 'order', type: 'number', defaultValue: 0, label: { en: 'Order', cs: 'Pořadí' } },
    { name: 'summary', type: 'textarea', localized: true, label: { en: 'Summary', cs: 'Shrnutí' } },
    {
      name: 'keywords',
      type: 'text',
      hasMany: true,
      localized: true,
      label: { en: 'Search keywords', cs: 'Klíčová slova pro vyhledávání' },
      admin: {
        description: {
          en: 'Terms the learner or AI may use when searching this article.',
          cs: 'Výrazy, které může čtenář nebo AI použít při hledání článku.',
        },
      },
    },
    {
      name: 'video',
      type: 'upload',
      relationTo: 'media',
      localized: true,
      label: { en: 'Overview video', cs: 'Úvodní video' },
      filterOptions: { mimeType: { in: ['video/mp4', 'video/webm'] } },
    },
    {
      name: 'body',
      type: 'textarea',
      localized: true,
      required: true,
      label: { en: 'Markdown body', cs: 'Text v Markdownu' },
    },
    {
      name: 'links',
      type: 'array',
      localized: true,
      label: { en: 'Related links', cs: 'Související odkazy' },
      fields: [
        { name: 'label', type: 'text', required: true, label: { en: 'Label', cs: 'Popisek' } },
        {
          name: 'url',
          type: 'text',
          required: true,
          validate: validLinkUrl,
          label: { en: 'URL', cs: 'URL' },
        },
      ],
    },
  ],
}
