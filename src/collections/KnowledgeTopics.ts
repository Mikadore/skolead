import type { CollectionConfig } from 'payload'

import { isAdmin, isSignedIn } from './access'
import { validateSlug } from './validation'

export const KnowledgeTopics: CollectionConfig = {
  slug: 'knowledge-topics',
  labels: {
    singular: { en: 'Knowledge topic', cs: 'Téma znalostní báze' },
    plural: { en: 'Knowledge topics', cs: 'Témata znalostní báze' },
  },
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'order', 'updatedAt'] },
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
      name: 'description',
      type: 'textarea',
      localized: true,
      label: { en: 'Description', cs: 'Popis' },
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
          en: 'Stable identifier used by the seed. The topic "tools" gets its own overview page.',
          cs: 'Stálý identifikátor pro seed. Téma "tools" má vlastní přehledovou stránku.',
        },
      },
    },
  ],
}
