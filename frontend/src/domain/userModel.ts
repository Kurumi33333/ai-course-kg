import type { Role, User } from '../types'

export type UserRoleGroup = {
  role: Role
  label: string
  users: User[]
}

const rolePresentation = {
  admin: { label: '管理员', tone: 'info' },
  user: { label: '学习者', tone: 'muted' },
} satisfies Record<Role, { label: string; tone: 'info' | 'muted' }>

const statusPresentation = {
  active: { label: '启用', accountLabel: '账号正常', tone: 'success' },
  inactive: { label: '停用', accountLabel: '账号停用', tone: 'danger' },
} as const

const roleOrder: Role[] = ['admin', 'user']

export function userRolePresentation(role: Role) {
  return rolePresentation[role]
}

export function userStatusPresentation(isActive: boolean) {
  return statusPresentation[isActive ? 'active' : 'inactive']
}

export function userStatusActionLabel(isActive: boolean) {
  return userStatusPresentation(!isActive).label
}

export function groupUsersByRole(users: User[]): UserRoleGroup[] {
  return roleOrder.flatMap((role) => {
    const groupedUsers = users.filter((user) => user.role === role)
    return groupedUsers.length
      ? [{ role, label: userRolePresentation(role).label, users: groupedUsers }]
      : []
  })
}

export function userInitials(username: string) {
  return username.slice(0, 2).toUpperCase()
}
