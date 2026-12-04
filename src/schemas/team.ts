import { z } from 'zod'

/**
 * Team member contracts, shared by the placeholder team and the "Add member"
 * form. Roles and tags are message keys under `team.roles` and `team.tags`.
 * Zod messages are keys under `team.add.errors`.
 */

export const teamRoles = [
  'shiftSupervisor',
  'qualityInspector',
  'maintenanceTechnician',
  'logisticsCoordinator',
  'lineOperator',
  'productionPlanner',
] as const

export const teamTags = [
  'lineA',
  'lineB',
  'nightShift',
  'onCall',
  'quality',
  'logistics',
  'planning',
] as const

export const teamRoleSchema = z.enum(teamRoles)
export const teamTagSchema = z.enum(teamTags)

export type TeamRole = z.infer<typeof teamRoleSchema>
export type TeamTag = z.infer<typeof teamTagSchema>

export const addTeamMemberSchema = z.object({
  name: z.string().trim().min(1, 'nameRequired').max(80, 'nameTooLong'),
  role: teamRoleSchema,
  tags: z.array(teamTagSchema),
})

export type AddTeamMemberValues = z.infer<typeof addTeamMemberSchema>

/** Translation keys used by the add member form schema, under `team.add.errors`. */
export type AddTeamMemberError = 'nameRequired' | 'nameTooLong'

/** Narrows a Zod message to a known translation key (type guard, no cast). */
export function isAddTeamMemberError(message: unknown): message is AddTeamMemberError {
  return message === 'nameRequired' || message === 'nameTooLong'
}
