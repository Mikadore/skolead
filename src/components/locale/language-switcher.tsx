'use client'

import { useTransition } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { Languages } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { setLocale } from '@/app/actions/locale'
import { locales, type Locale } from '@/i18n/config'

/**
 * Language switcher for the learner interface. Persists the choice in a
 * cookie via a server action; no locale-prefixed URLs.
 */
export function LanguageSwitcher() {
  const t = useTranslations('language')
  const locale = useLocale()
  const [isPending, startTransition] = useTransition()

  function changeLocale(next: Locale) {
    if (next === locale) return
    startTransition(async () => {
      await setLocale(next)
    })
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          aria-label={t('label')}
          disabled={isPending}
          className="gap-1.5 px-2"
        >
          <Languages aria-hidden />
          <span className="text-sm uppercase">{locale}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>{t('label')}</DropdownMenuLabel>
        {locales.map((candidate) => (
          <DropdownMenuItem
            key={candidate}
            onClick={() => changeLocale(candidate)}
            aria-current={candidate === locale}
            className={candidate === locale ? 'bg-accent' : undefined}
          >
            {t(candidate)}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
