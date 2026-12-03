'use server'

import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'

import { isLocale, localeCookieName } from '@/i18n/config'

/**
 * Persists the learner locale in a cookie. Cookie-based selection keeps
 * learner language independent from Payload admin and avoids locale-prefixed
 * URLs. This is one of the few intentional server actions.
 */
export async function setLocale(locale: string): Promise<void> {
  if (!isLocale(locale)) return
  const store = await cookies()
  store.set(localeCookieName, locale, {
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
    sameSite: 'lax',
    httpOnly: false,
  })
  revalidatePath('/', 'layout')
}
