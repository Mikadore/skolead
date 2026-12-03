'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { logoutWithPayload } from '@/lib/auth-client'

/**
 * Sign out by calling Payload's native logout endpoint, which clears the
 * session cookie server-side.
 */
export function SignOutButton() {
  const tNav = useTranslations('nav')
  const tCommon = useTranslations('common')
  const router = useRouter()
  const [isPending, setIsPending] = useState(false)

  async function signOut() {
    setIsPending(true)
    try {
      await logoutWithPayload()
      router.refresh()
    } catch {
      toast.error(tCommon('error'))
    } finally {
      setIsPending(false)
    }
  }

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
