import type { CollectionConfig } from 'payload'

import { isAdmin, isSignedIn } from './access'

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
  ],
}
