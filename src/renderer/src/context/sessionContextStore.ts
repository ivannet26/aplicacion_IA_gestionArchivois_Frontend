import { createContext } from 'react'
import type { Session } from '@supabase/supabase-js'
import type { UserProfile } from '@renderer/types/auth'
import type { StatusResponse } from '@renderer/types/access.types'

export interface SessionContextValue {
  session: Session | null
  profile: UserProfile | null
  loading: boolean
  backendError: string | null
  backendErrorCode: string | null
  refreshProfile: () => Promise<UserProfile | null>
  signOut: () => Promise<void>
  accessStatus: StatusResponse | null
}

export const SessionContext = createContext<SessionContextValue | null>(null)
