import { AppShell } from '@/components/layout/app-shell'
import type { SidebarStreak } from '@/components/layout/app-sidebar'
import { requirePageUser } from '@/server/auth/page'

/**
 * Placeholder streak until onboarding progress is tracked. Replace with the
 * signed-in user's real progress once it is stored in Payload.
 */
const placeholderStreak: SidebarStreak = { days: 12, day: 12, total: 90 }

/** Signed-in learner pages, framed by the app sidebar. */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requirePageUser()

  return (
    <AppShell
      user={{ email: user.email, name: user.name, role: user.role }}
      streak={placeholderStreak}
    >
      {children}
    </AppShell>
  )
}
