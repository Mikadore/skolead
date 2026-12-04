import type { TeamRole, TeamTag } from '@/schemas/team'

/**
 * Placeholder team until team membership is stored in Payload. Names are
 * synthetic; roles and tags come from `src/schemas/team.ts`.
 */

export const avatarTones = ['green', 'blue', 'amber', 'violet', 'red', 'gray'] as const

export type AvatarTone = (typeof avatarTones)[number]

export interface TeamMember {
  id: string
  name: string
  role: TeamRole
  tags: TeamTag[]
  tone: AvatarTone
}

export const placeholderTeam: TeamMember[] = [
  {
    id: 'pd',
    name: 'Petr Dvořák',
    role: 'shiftSupervisor',
    tags: ['lineA', 'nightShift'],
    tone: 'green',
  },
  { id: 'ls', name: 'Lucie Svobodová', role: 'qualityInspector', tags: ['quality'], tone: 'blue' },
  {
    id: 'tk',
    name: 'Tomáš Král',
    role: 'maintenanceTechnician',
    tags: ['lineB', 'onCall'],
    tone: 'amber',
  },
  {
    id: 'ep',
    name: 'Eva Procházková',
    role: 'logisticsCoordinator',
    tags: ['logistics'],
    tone: 'violet',
  },
  { id: 'mc', name: 'Martin Černý', role: 'lineOperator', tags: ['lineA'], tone: 'red' },
  {
    id: 'kv',
    name: 'Kateřina Veselá',
    role: 'productionPlanner',
    tags: ['planning'],
    tone: 'gray',
  },
]
