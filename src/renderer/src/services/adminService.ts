import { apiRequest } from '@renderer/services/apiClient'
import type {
  AccessDecisionRecord,
  AdminDashboardModule,
  AdminRoleRecord,
  AdminUserRecord
} from '@renderer/types/admin.types'

export function getAdminUsers(): Promise<AdminUserRecord[]> {
  return apiRequest<AdminUserRecord[]>('/admin/users')
}

export function getAccessDecisions(): Promise<AccessDecisionRecord[]> {
  return apiRequest<AccessDecisionRecord[]>('/admin/access-decisions')
}

export function getAdminRoles(): Promise<AdminRoleRecord[]> {
  return apiRequest<AdminRoleRecord[]>('/admin/roles')
}

export function getDashboardModules(): Promise<AdminDashboardModule[]> {
  return apiRequest<AdminDashboardModule[]>('/admin/modules')
}

export function setUserRoles(userId: string, roleNames: string[]): Promise<{ message: string }> {
  return apiRequest<{ message: string }>(`/admin/users/${encodeURIComponent(userId)}/roles`, {
    method: 'PUT',
    body: JSON.stringify({ role_names: roleNames })
  })
}

export function setUserModules(userId: string, moduleKeys: string[]): Promise<{ message: string }> {
  return apiRequest<{ message: string }>(`/admin/users/${encodeURIComponent(userId)}/modules`, {
    method: 'PUT',
    body: JSON.stringify({ module_keys: moduleKeys })
  })
}

export function setRoleModules(
  roleName: string,
  moduleKeys: string[]
): Promise<{ message: string }> {
  return apiRequest<{ message: string }>(`/admin/roles/${encodeURIComponent(roleName)}/modules`, {
    method: 'PUT',
    body: JSON.stringify({ module_keys: moduleKeys })
  })
}
