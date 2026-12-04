'use client'

import { useState } from 'react'
import { nanoid } from 'nanoid'
import { useTranslations } from 'next-intl'
import { toast } from 'sonner'

import { PlaceholderBadge } from '@/components/placeholder-badge'
import type { AddTeamMemberValues } from '@/schemas/team'

import { AddMemberDialog } from './add-member-dialog'
import { avatarTones, type TeamMember } from './placeholder-members'
import { TeamList } from './team-list'

/**
 * My team header and list. Temporary: added members live in component state
 * only and disappear on reload, until team membership is stored in Payload.
 */
export function TeamView({ initialMembers }: { initialMembers: TeamMember[] }) {
  const t = useTranslations('team')
  const [members, setMembers] = useState(initialMembers)

  function addMember(values: AddTeamMemberValues) {
    setMembers((current) => [
      { id: nanoid(), ...values, tone: avatarTones[current.length % avatarTones.length] },
      ...current,
    ])
    toast.success(t('add.added', { name: values.name }))
  }

  return (
    <>
      <header className="border-b bg-card">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-end justify-between gap-6 px-4 pt-10 pb-8 sm:px-8 sm:pt-12 lg:px-12">
          <div>
            <p className="flex flex-wrap items-center gap-2 text-xs font-bold tracking-[0.12em] text-primary uppercase">
              {t('eyebrow', { count: members.length })}
              <PlaceholderBadge className="tracking-wide" />
            </p>
            <h1 className="mt-2 text-4xl font-bold tracking-tight sm:text-5xl">{t('title')}</h1>
            <p className="mt-3 max-w-2xl text-pretty text-muted-foreground">{t('subtitle')}</p>
          </div>
          <AddMemberDialog onAdd={addMember} />
        </div>
      </header>
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-8 lg:px-12">
        <TeamList members={members} />
      </div>
    </>
  )
}
