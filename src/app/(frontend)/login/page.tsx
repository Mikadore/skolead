import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'

import { LoginForm } from '@/components/auth/login-form'
import { getCurrentUser } from '@/server/auth'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('login')
  return { title: t('title') }
}

/** Minimal learner login. Signed-in users are redirected home. */
export default async function LoginPage() {
  const user = await getCurrentUser(await headers())
  if (user) redirect('/')

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 items-center justify-center px-4 py-14 sm:px-6">
      <LoginForm />
    </div>
  )
}
