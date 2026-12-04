import path from 'node:path'
import type { CollectionConfig } from 'payload'

import { isAdmin, isSignedIn } from './access'

export const Media: CollectionConfig = {
  slug: 'media',
  labels: {
    singular: { en: 'Media', cs: 'Média' },
    plural: { en: 'Media', cs: 'Média' },
  },
  admin: {
    description: {
      en: 'Shared images and videos. Embed an image in Markdown with ![a cute cat](/content/cat.png).',
      cs: 'Společné obrázky a videa. Obrázek vložíte do Markdownu pomocí ![kočka](/content/kocka.png).',
    },
    useAsTitle: 'filename',
  },
  access: {
    read: isSignedIn,
    create: isAdmin,
    update: isAdmin,
    delete: isAdmin,
  },
  upload: {
    staticDir: path.resolve(process.cwd(), 'media'),
    mimeTypes: ['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'video/mp4', 'video/webm'],
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      localized: true,
      label: { en: 'Alternative text', cs: 'Alternativní text' },
    },
  ],
}
