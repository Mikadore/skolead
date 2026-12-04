import { approvals101 } from '@/features/lesson/approvals-101'
import { LessonPlayer } from '@/features/lesson/lesson-player'
import { requirePageUser } from '@/server/auth/page'

/** Demo lesson. Not linked from the navigation yet; open /lesson directly. */
export default async function LessonPage() {
  await requirePageUser()

  return <LessonPlayer lesson={approvals101} />
}
