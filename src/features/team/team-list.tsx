'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { Search } from 'lucide-react'

import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import { cn } from '@/lib/utils'

import type { AvatarTone, TeamMember } from './placeholder-members'

const toneClasses: Record<AvatarTone, string> = {
  green: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
  blue: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300',
  amber: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  violet: 'bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300',
  red: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300',
  gray: 'bg-muted text-foreground/80',
}

/** Lowercase without diacritics, so "dvorak" finds "Dvořák". */
function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
}

function initials(name: string): string {
  const parts = name.split(/\s+/).filter(Boolean)
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase()
}

export function TeamList({ members }: { members: TeamMember[] }) {
  const t = useTranslations('team')
  const [query, setQuery] = useState('')

  const rows = members.map((member) => {
    const role = t(`roles.${member.role}`)
    const tags = member.tags.map((tag) => t(`tags.${tag}`))
    return { member, role, tags, haystack: normalize([member.name, role, ...tags].join(' | ')) }
  })
  // Match the whole query as a phrase, so "line a" does not also find "Line B".
  const phrase = normalize(query.trim().replace(/\s+/g, ' '))
  const results = rows.filter((row) => row.haystack.includes(phrase))

  return (
    <div className="flex flex-col gap-5">
      <InputGroup className="h-12 rounded-full bg-card px-3 shadow-xs dark:bg-card">
        <InputGroupAddon>
          <Search aria-hidden className="size-5" />
        </InputGroupAddon>
        <InputGroupInput
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t('searchPlaceholder')}
          aria-label={t('searchPlaceholder')}
        />
      </InputGroup>

      <p aria-live="polite" className="sr-only">
        {t('results', { count: results.length })}
      </p>

      {results.length === 0 ? (
        <p className="py-8 text-center text-muted-foreground">{t('noResults')}</p>
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {results.map(({ member, role, tags }) => (
            <li
              key={member.id}
              className="flex items-center gap-4 rounded-2xl border border-transparent bg-card p-4 shadow-xs"
            >
              <span
                aria-hidden
                className={cn(
                  'flex size-11 shrink-0 items-center justify-center rounded-full text-sm font-bold',
                  toneClasses[member.tone],
                )}
              >
                {initials(member.name)}
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-semibold">{member.name}</span>
                <span className="truncate text-sm text-muted-foreground">{role}</span>
              </span>
              <span className="shrink-0 text-right text-xs text-muted-foreground">
                {tags.join(' · ')}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
