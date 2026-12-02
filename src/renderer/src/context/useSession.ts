import { useContext } from 'react'
import { SessionContext } from '@renderer/context/sessionContextStore'
import type { SessionContextValue } from '@renderer/context/sessionContextStore'

export function useSession(): SessionContextValue {
  const context = useContext(SessionContext)
  if (!context) {
    throw new Error('useSession debe usarse dentro de <SessionProvider>')
  }
  return context
}
