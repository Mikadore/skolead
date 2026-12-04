/** Content editors are administrators; learners may read published records. */
interface AccessUser {
  req: { user?: { role?: string } | null }
}

export const isAdmin = ({ req: { user } }: AccessUser): boolean => user?.role === 'admin'

export const isSignedIn = ({ req: { user } }: AccessUser): boolean => Boolean(user)
