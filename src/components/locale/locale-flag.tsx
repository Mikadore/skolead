import { useId } from 'react'

import type { Locale } from '@/i18n/config'
import { cn } from '@/lib/utils'

/**
 * Small inline SVG flags for the language switcher. Emoji flags do not render
 * on Windows, so the flags are drawn here. Decorative only: the language name
 * is always shown or announced next to them.
 */
export function LocaleFlag({ locale, className }: { locale: Locale; className?: string }) {
  const clipId = useId()
  const classes = cn('h-3.5 w-5 shrink-0 overflow-hidden rounded-[2px]', className)

  if (locale === 'cs') {
    return (
      <svg viewBox="0 0 6 4" className={classes} aria-hidden>
        <rect width="6" height="4" fill="#d7141a" />
        <rect width="6" height="2" fill="#ffffff" />
        <path d="M0 0 3 2 0 4z" fill="#11457e" />
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 60 30" className={classes} aria-hidden>
      <clipPath id={clipId}>
        <path d="M30 15h30v15zv15H0zH0V0zV0h30z" />
      </clipPath>
      <path d="M0 0v30h60V0z" fill="#012169" />
      <path d="M0 0l60 30m0-30L0 30" stroke="#ffffff" strokeWidth="6" />
      <path
        d="M0 0l60 30m0-30L0 30"
        clipPath={`url(#${clipId})`}
        stroke="#c8102e"
        strokeWidth="4"
      />
      <path d="M30 0v30M0 15h60" stroke="#ffffff" strokeWidth="10" />
      <path d="M30 0v30M0 15h60" stroke="#c8102e" strokeWidth="6" />
    </svg>
  )
}
