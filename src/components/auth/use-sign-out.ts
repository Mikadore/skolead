import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import { logoutWithPayload } from '@/lib/auth-client'

/**
 * Sign out through Payload's logout endpoint, which clears the session cookie
 * server-side. `onSignedOut` decides where the user goes next.
 */
export function useSignOut(onSignedOut: () => void) {
  const t = useTranslations('common')
  const queryClient = useQueryClient()
  const [isPending, setIsPending] = useState(false)

  async function signOut() {
    setIsPending(true)
    try {
      await logoutWithPayload()
      // Drop cached identity/admin data so it cannot outlive the session.
      queryClient.clear()
      onSignedOut()
    } catch {
      toast.error(t('error'))
    } finally {
      setIsPending(false)
    }
  }

  return { signOut, isPending }
}
