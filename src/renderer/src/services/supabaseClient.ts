import { createClient } from '@supabase/supabase-js'
import type { SupabaseClient } from '@supabase/supabase-js'

const REMEMBER_PREF_KEY = 'gm.auth.remember'

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim()
const supabasePublishableKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? '').trim()

if (!supabaseUrl || !supabasePublishableKey) {
  throw new Error(
    'Faltan VITE_SUPABASE_URL o VITE_SUPABASE_PUBLISHABLE_KEY en desktop/.env (revisa desktop/.env.example).'
  )
}

if (supabasePublishableKey.startsWith('sb_secret_')) {
  throw new Error(
    'Error crítico de seguridad: VITE_SUPABASE_PUBLISHABLE_KEY contiene una clave secreta. Usa únicamente la clave publicable (sb_publishable_...).'
  )
}

export function setRememberSessionPreference(remember: boolean): void {
  try {
    window.localStorage.setItem(REMEMBER_PREF_KEY, remember ? 'true' : 'false')
  } catch {
    // Ignorar errores de almacenamiento restringido
  }
}

export function getRememberSessionPreference(): boolean {
  try {
    return window.localStorage.getItem(REMEMBER_PREF_KEY) !== 'false'
  } catch {
    return true
  }
}

const adaptiveStorage = {
  getItem: (key: string): string | null => {
    try {
      return window.localStorage.getItem(key) ?? window.sessionStorage.getItem(key)
    } catch {
      return null
    }
  },
  setItem: (key: string, value: string): void => {
    try {
      if (getRememberSessionPreference()) {
        window.localStorage.setItem(key, value)
        window.sessionStorage.removeItem(key)
      } else {
        window.sessionStorage.setItem(key, value)
        window.localStorage.removeItem(key)
      }
    } catch {
      // Ignorar errores de almacenamiento
    }
  },
  removeItem: (key: string): void => {
    try {
      window.localStorage.removeItem(key)
      window.sessionStorage.removeItem(key)
    } catch {
      // Ignorar errores de almacenamiento
    }
  }
}

export const supabase: SupabaseClient = createClient(supabaseUrl, supabasePublishableKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
    storage: adaptiveStorage
  }
})
