import { companyHoliday } from '@/features/lesson/company-holiday'
import { LessonPlayer } from '@/features/lesson/lesson-player'
import { requirePageUser } from '@/server/auth/page'

/** Company-wide holiday lesson. Not linked from the navigation yet; open /holiday directly. */
export default async function HolidayLessonPage() {
  await requirePageUser()

  return <LessonPlayer lesson={companyHoliday} />
}
