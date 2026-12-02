// Tipos compartidos del flujo de autenticación y perfil de usuario (Fase 2).

export type AuthStage = 'login' | 'registro' | 'recuperacion'

export type ProfileStatus = 'pending_approval' | 'active' | 'rejected' | 'suspended'

export interface UserProfile {
  id: string
  email: string | null
  full_name: string
  avatar_url: string | null
  status: ProfileStatus
  roles: string[]
  modules: string[]
  approved_by: string | null
  approved_at: string | null
  created_at: string
  updated_at: string
}

export interface LoginPayload {
  email: string
  password: string
  remember: boolean
}

export interface RegisterPayload {
  name: string
  email: string
  password: string
}

export interface AuthActionResult {
  success: boolean
  message: string
  requiresEmailConfirmation?: boolean
  profile?: UserProfile
  errorCode?: string
}

export interface BackendErrorPayload {
  error: {
    code: string
    message: string
    details: unknown
    request_id: string | null
  }
}
