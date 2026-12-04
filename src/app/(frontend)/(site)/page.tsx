import { redirect } from 'next/navigation'

/** Take visitors directly to the learner home, which requires a session. */
export default function HomePage() {
  redirect('/home')
}
