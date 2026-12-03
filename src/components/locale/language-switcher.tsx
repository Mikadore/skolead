'use client'

import { useTransition } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { ChevronUp, Languages } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { LocaleFlag } from '@/components/locale/locale-flag'
import { setLocale } from '@/app/actions/locale'
import { locales, type Locale } from '@/i18n/config'

/**
 * Language switcher for the learner interface. Persists the choice in a
 * cookie via a server action; no locale-prefixed URLs.
 *
 * `header` (default) is the compact button in the site header; `sidebar` shows
 * the flag and language name and opens upwards, for the bottom of the sidebar.
 */
export function LanguageSwitcher({ variant = 'header' }: { variant?: 'header' | 'sidebar' }) {
  const t = useTranslations('language')
  const locale = useLocale()
  const [isPending, startTransition] = useTransition()
  const isSidebar = variant === 'sidebar'

  function changeLocale(next: Locale) {
    if (next === locale) return
    startTransition(async () => {
      await setLocale(next)
    })
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        {isSidebar ? (
          <Button
            variant="outline"
            aria-label={t('label')}
            disabled={isPending}
            className="h-11 w-fit gap-2 rounded-xl border-sidebar-border bg-transparent px-3 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground dark:bg-transparent"
          >
            <LocaleFlag locale={locale} />
            <span>{t(locale)}</span>
            <ChevronUp aria-hidden className="opacity-70" />
          </Button>
        ) : (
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
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align={isSidebar ? 'start' : 'end'} side={isSidebar ? 'top' : 'bottom'}>
        <DropdownMenuLabel>{t('label')}</DropdownMenuLabel>
        {locales.map((candidate) => (
          <DropdownMenuItem
            key={candidate}
            onClick={() => changeLocale(candidate)}
            aria-current={candidate === locale}
            className={candidate === locale ? 'bg-accent' : undefined}
          >
            {isSidebar ? <LocaleFlag locale={candidate} /> : null}
            {t(candidate)}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
