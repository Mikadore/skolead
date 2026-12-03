import type { AccessArgs, CollectionConfig, Where } from 'payload'

import type { User } from '@/payload-types'

/**
 * Identity fields live on this single authentication-enabled collection.
 * Access control here is the source of truth; the application auth boundary
 * in `src/server/auth` builds on top of it.
 */

interface AccessContext {
  req: { user?: Pick<User, 'role'> | null }
}

const isAdmin = ({ req: { user } }: AccessContext): boolean => user?.role === 'admin'

/** Authenticated users may only read and update their own document. */
const isSelfOrAdmin = ({ req: { user } }: AccessArgs<User>): boolean | Where => {
  if (user?.role === 'admin') return true
  if (user) return { id: { equals: user.id } }
  return false
}

export const Users: CollectionConfig = {
  slug: 'users',
  // Admin labels per admin language (see `i18n` in src/payload.config.ts).
  labels: {
    singular: { en: 'User', cs: 'Uživatel' },
    plural: { en: 'Users', cs: 'Uživatelé' },
  },
  admin: {
    useAsTitle: 'email',
  },
  auth: true,
  access: {
    // Only administrators may use the Payload admin interface.
    admin: isAdmin,
    // Public user creation is disabled. Accounts are created by
    // administrators (or the seed script).
    create: isAdmin,
    delete: isAdmin,
    // Clears the failed-login lockout. Payload's default allows any signed-in user.
    unlock: isAdmin,
    read: isSelfOrAdmin,
    update: isSelfOrAdmin,
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      label: { en: 'Display name', cs: 'Zobrazované jméno' },
    },
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'user',
      label: { en: 'Role', cs: 'Role' },
      options: [
        { label: { en: 'User', cs: 'Uživatel' }, value: 'user' },
        { label: { en: 'Admin', cs: 'Administrátor' }, value: 'admin' },
      ],
      // Field-level access control: only administrators may create or change
      // roles, so users cannot elevate themselves.
      access: {
        create: isAdmin,
        update: isAdmin,
      },
    },
  ],
}
