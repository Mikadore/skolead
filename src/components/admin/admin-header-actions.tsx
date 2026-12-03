'use client'

import { useEffect, useRef } from 'react'
import { Button, useLocale, useTranslation } from '@payloadcms/ui'

import { isLocale } from '@/i18n/config'
import type { AdminTranslationKeys, AdminTranslations } from '@/i18n/admin-translations'

/**
 * Top-right actions in the Payload admin: a link back to the learner site.
 *
 * It also keeps the admin interface language in step with Payload's built-in
 * "Locale" dropdown, so that single dropdown switches both the edited content
 * language and the admin UI language (`payload-lng` cookie). The learner
 * locale (`NEXT_LOCALE`) stays independent.
 */
export function AdminHeaderActions() {
  const { i18n, switchLanguage, t } = useTranslation<AdminTranslations, AdminTranslationKeys>()
  const locale = useLocale()
  const requested = useRef<string | null>(null)

  const code = locale?.code
  useEffect(() => {
    if (code === i18n.language) {
      requested.current = null
      return
    }
    if (!switchLanguage || !isLocale(code)) return
    // Avoid repeat requests while the refresh for this language is in flight.
    if (requested.current === code) return
    requested.current = code
    void switchLanguage(code)
  }, [code, i18n.language, switchLanguage])

  return (
    <Button el="anchor" url="/" buttonStyle="secondary" size="small" margin={false}>
      {t('custom:backToSite')}
    </Button>
  )
}
