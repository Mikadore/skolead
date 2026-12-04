import type { CollectionConfig } from 'payload'

import { articleContentTypes } from '@/schemas/knowledge-base'

import { isAdmin, isSignedIn } from './access'
import { validateSlug, validLinkUrl } from './validation'

const contentTypeLabels: Record<(typeof articleContentTypes)[number], { en: string; cs: string }> =
  {
    lesson: { en: 'Lesson', cs: 'Lekce' },
    document: { en: 'Document', cs: 'Dokument' },
    presentation: { en: 'Presentation', cs: 'Prezentace' },
    link: { en: 'Link', cs: 'Odkaz' },
    tool: { en: 'Tool', cs: 'Nástroj' },
  }

export const Articles: CollectionConfig = {
  slug: 'articles',
  labels: {
    singular: { en: 'Knowledge article', cs: 'Článek znalostní báze' },
    plural: { en: 'Knowledge articles', cs: 'Články znalostní báze' },
  },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'topic', 'contentType', 'order', 'updatedAt'],
  },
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
    {
      name: 'slug',
      type: 'text',
      unique: true,
      index: true,
      validate: validateSlug,
      label: { en: 'Slug', cs: 'Identifikátor' },
      admin: {
        position: 'sidebar',
        description: {
          en: 'Optional. Gives the article the address /knowledge-base/<slug>.',
          cs: 'Nepovinné. Článek bude dostupný na adrese /knowledge-base/<identifikátor>.',
        },
      },
    },
    {
      name: 'contentType',
      type: 'select',
      required: true,
      defaultValue: 'document',
      options: articleContentTypes.map((value) => ({ value, label: contentTypeLabels[value] })),
      label: { en: 'Content type', cs: 'Typ obsahu' },
      admin: { position: 'sidebar' },
    },
    {
      name: 'source',
      type: 'text',
      label: { en: 'Source', cs: 'Zdroj' },
      admin: {
        position: 'sidebar',
        description: {
          en: 'Where the original lives, e.g. SharePoint or Intranet.',
          cs: 'Kde je originál, např. SharePoint nebo intranet.',
        },
      },
    },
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
      name: 'tool',
      type: 'group',
      label: { en: 'Tool access', cs: 'Přístup k nástroji' },
      admin: { condition: (data) => data?.contentType === 'tool' },
      fields: [
        {
          name: 'url',
          type: 'text',
          validate: validLinkUrl,
          label: { en: 'Launch URL', cs: 'Adresa nástroje' },
        },
        {
          name: 'access',
          type: 'textarea',
          localized: true,
          label: { en: 'How to get access', cs: 'Jak získat přístup' },
        },
      ],
    },
    {
      type: 'collapsible',
      label: { en: 'Search and AI metadata', cs: 'Metadata pro vyhledávání a AI' },
      admin: {
        description: {
          en: 'Used by knowledge base search and as an index for the AI assistant.',
          cs: 'Používá vyhledávání ve znalostní bázi a AI asistent jako index.',
        },
      },
      fields: [
        {
          name: 'keywords',
          type: 'text',
          hasMany: true,
          localized: true,
          label: { en: 'Keywords', cs: 'Klíčová slova' },
        },
        {
          name: 'questions',
          type: 'text',
          hasMany: true,
          localized: true,
          label: { en: 'Questions this answers', cs: 'Otázky, na které odpovídá' },
        },
      ],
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
