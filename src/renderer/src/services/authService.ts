import type { AuthError } from '@supabase/supabase-js'
import { BackendApiError, apiRequest } from './apiClient'
import { setRememberSessionPreference, supabase } from './supabaseClient'
import type {
  AuthActionResult,
  LoginPayload,
  RegisterPayload,
  UserProfile
} from '@renderer/types/auth'

const OAUTH_REDIRECT_URL = 'gm-ingenieros://auth/callback'

function mapSupabaseAuthError(error: AuthError): string {
  const msg = (error.message ?? '').toLowerCase()
  if (msg.includes('invalid login credentials')) {
    return 'Correo electrónico o contraseña incorrectos.'
  }
  if (msg.includes('email not confirmed')) {
    return 'Debes confirmar tu correo electrónico antes de iniciar sesión. Revisa tu bandeja de entrada o spam.'
  }
  if (msg.includes('user already registered')) {
    return 'Ya existe una cuenta registrada con este correo electrónico.'
  }
  if (msg.includes('rate limit') || error.status === 429) {
    return 'Demasiados intentos seguidos. Espera unos minutos antes de volver a intentarlo.'
  }
  if (msg.includes('provider is not enabled')) {
    return 'El inicio de sesión con Google aún no está habilitado en el proyecto de Supabase.'
  }
  return error.message || 'Ocurrió un error de autenticación.'
}

export async function fetchCurrentUserProfile(accessToken?: string): Promise<UserProfile> {
  return apiRequest<UserProfile>('/auth/me', {
    method: 'GET',
    accessToken
  })
}

export async function updateProfileAvatar(avatarUrl: string | null): Promise<UserProfile> {
  return apiRequest<UserProfile>('/auth/me/avatar', {
    method: 'PATCH',
    body: JSON.stringify({ avatar_url: avatarUrl })
  })
}

export async function login(payload: LoginPayload): Promise<AuthActionResult> {
  setRememberSessionPreference(payload.remember)

  const { data, error } = await supabase.auth.signInWithPassword({
    email: payload.email.trim(),
    password: payload.password
  })

  if (error || !data.session) {
    return {
      success: false,
      message: error ? mapSupabaseAuthError(error) : 'No se pudo iniciar sesión.'
    }
  }

  try {
    const profile = await fetchCurrentUserProfile(data.session.access_token)
    return {
      success: true,
      message: `Bienvenido, ${profile.full_name}.`,
      profile
    }
  } catch (err) {
    if (err instanceof BackendApiError) {
      if (err.code === 'account_suspended' || err.code === 'account_rejected') {
        await supabase.auth.signOut()
      }
      return {
        success: false,
        message: err.message,
        errorCode: err.code
      }
    }
    return {
      success: false,
      message: 'Sesión autenticada, pero no se pudo verificar tu perfil con el servidor.'
    }
  }
}

export async function register(payload: RegisterPayload): Promise<AuthActionResult> {
  setRememberSessionPreference(true)

  const { data, error } = await supabase.auth.signUp({
    email: payload.email.trim(),
    password: payload.password,
    options: {
      emailRedirectTo: OAUTH_REDIRECT_URL,
      data: {
        full_name: payload.name.trim()
      }
    }
  })

  if (error) {
    return {
      success: false,
      message: mapSupabaseAuthError(error)
    }
  }

  // Cuando el correo ya existe y la confirmación está activa, Supabase devuelve identities vacío.
  if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    return {
      success: false,
      message: 'Ya existe una cuenta registrada con este correo electrónico.'
    }
  }

  if (data.session) {
    try {
      const profile = await fetchCurrentUserProfile(data.session.access_token)
      return {
        success: true,
        message: 'Cuenta creada correctamente. Tu perfil quedó pendiente de aprobación.',
        profile
      }
    } catch {
      return {
        success: true,
        message: 'Cuenta creada correctamente.'
      }
    }
  }

  return {
    success: true,
    requiresEmailConfirmation: true,
    message:
      'Cuenta creada. Te enviamos un enlace de confirmación a tu correo electrónico para activar tu acceso.'
  }
}

export async function recoverPassword(email: string): Promise<AuthActionResult> {
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: OAUTH_REDIRECT_URL
  })

  if (error) {
    return {
      success: false,
      message: mapSupabaseAuthError(error)
    }
  }

  return {
    success: true,
    message: 'Enlace de recuperación enviado a tu correo electrónico.'
  }
}

export async function signInWithGoogle(): Promise<AuthActionResult> {
  setRememberSessionPreference(true)

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: OAUTH_REDIRECT_URL,
      skipBrowserRedirect: true
    }
  })

  if (error || !data?.url) {
    return {
      success: false,
      message: error
        ? mapSupabaseAuthError(error)
        : 'No se pudo iniciar la autenticación con Google.'
    }
  }

  if (window.authBridge?.openExternalUrl) {
    const opened = await window.authBridge.openExternalUrl(data.url)
    if (!opened) {
      return {
        success: false,
        message: 'No se pudo abrir el navegador para autenticar con Google.'
      }
    }
  } else {
    window.open(data.url, '_blank', 'noopener,noreferrer')
  }

  return {
    success: true,
    message: 'Completa el inicio de sesión con Google en tu navegador.'
  }
}

export async function handleOAuthCallbackUrl(rawUrl: string): Promise<AuthActionResult> {
  try {
    const parsed = new URL(rawUrl)
    const errorDescription =
      parsed.searchParams.get('error_description') ??
      new URLSearchParams(parsed.hash.replace(/^#/, '')).get('error_description')

    if (errorDescription) {
      return {
        success: false,
        message: decodeURIComponent(errorDescription)
      }
    }

    const code = parsed.searchParams.get('code')
    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code)
      if (error) {
        return { success: false, message: mapSupabaseAuthError(error) }
      }
      const profile = await fetchCurrentUserProfile()
      return {
        success: true,
        message: `Sesión iniciada como ${profile.full_name}.`,
        profile
      }
    }

    const hashParams = new URLSearchParams(parsed.hash.replace(/^#/, ''))
    const accessToken = hashParams.get('access_token')
    const refreshToken = hashParams.get('refresh_token')

    if (accessToken && refreshToken) {
      const { error } = await supabase.auth.setSession({
        access_token: accessToken,
        refresh_token: refreshToken
      })
      if (error) {
        return { success: false, message: mapSupabaseAuthError(error) }
      }
      const profile = await fetchCurrentUserProfile(accessToken)
      return {
        success: true,
        message: `Sesión iniciada como ${profile.full_name}.`,
        profile
      }
    }

    return {
      success: false,
      message: 'El enlace de retorno no contenía credenciales válidas.'
    }
  } catch (err) {
    if (err instanceof BackendApiError) {
      if (err.code === 'account_suspended' || err.code === 'account_rejected') {
        await supabase.auth.signOut()
      }
      return { success: false, message: err.message, errorCode: err.code }
    }
    return {
      success: false,
      message: 'No se pudo procesar el retorno de autenticación.'
    }
  }
}

export async function logout(): Promise<void> {
  await supabase.auth.signOut()
}
