import { cookies } from 'next/headers'
import { getRequestConfig } from 'next-intl/server'
import { defaultLocale, isLocale, localeCookieName } from './config'

/**
 * next-intl configuration without i18n routing.
 *
 * The learner locale is stored in a cookie (no locale-prefixed URLs), which
 * keeps learner language selection independent from the Payload admin
 * interface. Values are validated centrally via `isLocale`.
 */
export default getRequestConfig(async () => {
  const cookieValue = (await cookies()).get(localeCookieName)?.value
  const locale = isLocale(cookieValue) ? cookieValue : defaultLocale

  return {
    locale,
    messages: (await import(`../messages/${locale}.json`)).default,
  }
})
