import { placeholderTeam } from '@/features/team/placeholder-members'
import { TeamView } from '@/features/team/team-view'
import { requirePageUser } from '@/server/auth/page'

export default async function TeamPage() {
  await requirePageUser()

  return (
    <div className="min-h-full bg-muted/50">
      {/* Placeholder data until team membership is stored in Payload. */}
      <TeamView initialMembers={placeholderTeam} />
    </div>
  )
}
