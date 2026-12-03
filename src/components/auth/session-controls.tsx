'use client'

import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'

import { useSignOut } from '@/components/auth/use-sign-out'
import { Button } from '@/components/ui/button'

/** Header sign-out: stays on the page and re-renders it signed out. */
export function SignOutButton() {
  const tNav = useTranslations('nav')
  const router = useRouter()
  const { signOut, isPending } = useSignOut(() => router.refresh())

  return (
    <Button variant="ghost" size="sm" onClick={() => void signOut()} disabled={isPending}>
      {tNav('logout')}
    </Button>
  )
}

export function SignInLink() {
  const tNav = useTranslations('nav')
  return (
    <Button asChild variant="ghost" size="sm">
      <a href="/login">{tNav('login')}</a>
    </Button>
  )
}
