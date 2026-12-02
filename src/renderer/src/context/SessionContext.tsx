import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { BackendApiError } from '@renderer/services/apiClient'
import {
  fetchCurrentUserProfile,
  handleOAuthCallbackUrl,
  logout as signOutService
} from '@renderer/services/authService'
import { supabase } from '@renderer/services/supabaseClient'
import type { UserProfile } from '@renderer/types/auth'
import { SessionContext } from '@renderer/context/sessionContextStore'
import type { SessionContextValue } from '@renderer/context/sessionContextStore'
import type { Session } from '@supabase/supabase-js'
import type { StatusResponse } from '@renderer/types/access.types'
import { statusRequest } from '@renderer/services/accessService'

export function SessionProvider({ children }: { children: ReactNode }): React.JSX.Element {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [backendError, setBackendError] = useState<string | null>(null)
  const [backendErrorCode, setBackendErrorCode] = useState<string | null>(null)
  const [accessStatus, setAccessStatus] = useState<StatusResponse | null>(null)
  const syncProfile = useCallback(async (accessToken?: string): Promise<UserProfile | null> => {
    try {
      setBackendError(null)
      setBackendErrorCode(null)
      
      const fetched = await fetchCurrentUserProfile(accessToken)
      const statusFinal = await statusRequest();
      setAccessStatus(statusFinal)
      setProfile(fetched)
      return fetched
    } catch (err) {
      if (err instanceof BackendApiError) {
        setBackendError(err.message)
        setBackendErrorCode(err.code)
        if (err.code === 'account_suspended' || err.code === 'account_rejected') {
          await supabase.auth.signOut()
          setSession(null)
          setProfile(null)
        }
      } else {
        setBackendError('No se pudo verificar tu perfil con el servidor.')
        setBackendErrorCode('unknown_error')
      }
      return null
    }
  }, [])

  const refreshProfile = useCallback(async (): Promise<UserProfile | null> => {
    const { data } = await supabase.auth.getSession()
    if (!data.session) {
      setProfile(null)
      return null
    }
    return syncProfile(data.session.access_token)
  }, [syncProfile])

  const signOut = useCallback(async (): Promise<void> => {
    await signOutService()
    setSession(null)
    setProfile(null)
    setBackendError(null)
    setBackendErrorCode(null)
    setAccessStatus(null)
  }, [])

  useEffect(() => {
    let mounted = true

    async function initializeSession(): Promise<void> {
      try {
        const { data } = await supabase.auth.getSession()
        if (!mounted) return
        setSession(data.session)
        if (data.session) {
          await syncProfile(data.session.access_token)
        }
      } finally {
        if (mounted) {
          setLoading(false)
        }
      }
    }

    initializeSession()

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return
      setSession(nextSession)
      if (!nextSession) {
        setProfile(null)
      } else {
        void syncProfile(nextSession.access_token)
      }
    })

    const unsubscribeOAuth = window.authBridge?.onOAuthCallback(async (callbackUrl) => {
      if (!mounted) return
      setLoading(true)
      try {
        const result = await handleOAuthCallbackUrl(callbackUrl)
        if (!result.success) {
          setBackendError(result.message)
          setBackendErrorCode(result.errorCode ?? 'oauth_error')
        } else if (result.profile) {
          setProfile(result.profile)
        }
      } finally {
        if (mounted) {
          setLoading(false)
        }
      }
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
      unsubscribeOAuth?.()
    }
  }, [syncProfile])

  const value = useMemo<SessionContextValue>(
    () => ({
      session,
      profile,
      loading,
      backendError,
      backendErrorCode,
      refreshProfile,
      signOut,
      accessStatus
    }),
    [session, profile, loading, backendError, backendErrorCode, refreshProfile, signOut,accessStatus]
  )



  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}
