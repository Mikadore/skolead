'use client'

import { useEffect, useRef } from 'react'
import { Button, useLocale, useTranslation } from '@payloadcms/ui'

import { isLocale } from '@/i18n/config'
import type { AdminTranslationKeys, AdminTranslations } from '@/i18n/admin-translations'

/**
 * Top-right actions in the Payload admin: a link back to the learner site.
 *
 * It also switches the admin interface language (`payload-lng` cookie) when
 * the editor changes Payload's built-in "Locale" dropdown, so one dropdown
 * changes both the edited content and the admin UI. It reacts only to changes,
 * so the language chosen on the Account page is kept and the first load does
 * not refresh. The learner locale (`NEXT_LOCALE`) stays independent.
 */
export function AdminHeaderActions() {
  const { switchLanguage, t } = useTranslation<AdminTranslations, AdminTranslationKeys>()
  const locale = useLocale()
  const code = locale?.code
  const previousCode = useRef(code)

  useEffect(() => {
    if (code === previousCode.current) return
    previousCode.current = code
    // switchLanguage logs its own errors and refreshes the page on success.
    if (switchLanguage && isLocale(code)) void switchLanguage(code)
  }, [code, switchLanguage])

  return (
    <Button el="anchor" url="/" buttonStyle="secondary" size="small" margin={false}>
      {t('custom:backToSite')}
    </Button>
  )
}
