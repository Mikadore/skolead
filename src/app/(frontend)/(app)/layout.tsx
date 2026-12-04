import { AppShell } from '@/components/layout/app-shell'
import { requirePageUser } from '@/server/auth/page'

/** Signed-in learner pages, framed by the app sidebar. */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requirePageUser()

  return (
    <AppShell user={{ email: user.email, name: user.name, role: user.role }}>{children}</AppShell>
  )
}
