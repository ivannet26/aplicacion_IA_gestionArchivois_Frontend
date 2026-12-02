export type AdminUserStatus = 'pending_approval' | 'active' | 'rejected' | 'suspended'
export type AccessDecisionStatus = 'approved' | 'rejected'

export interface AdminUserRecord {
  id: string
  full_name: string
  email: string | null
  avatar_url: string | null
  status: AdminUserStatus
  roles: string[]
  module_keys: string[]
  created_at: string
}

export interface AdminRoleRecord {
  name: string
  module_keys: string[]
}

export interface AdminDashboardModule {
  key: string
  label: string
}

export interface AccessDecisionRecord {
  id_request: string
  user_id: string
  full_name: string
  email: string | null
  message: string
  status: AccessDecisionStatus
  created_at: string
  reviewed_by: string | null
  reviewer_name: string | null
  reviewed_at: string | null
  rejection_reason: string | null
}
