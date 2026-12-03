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
    read: isSelfOrAdmin,
    update: isSelfOrAdmin,
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      label: 'Display name',
    },
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'user',
      options: [
        { label: 'User', value: 'user' },
        { label: 'Admin', value: 'admin' },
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
