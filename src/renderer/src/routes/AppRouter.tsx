import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { LoaderCircle } from 'lucide-react'
import { SessionProvider } from '@renderer/context/SessionContext'
import { useSession } from '@renderer/context/useSession'
import Login from '@renderer/pages/Login'
import AccessStatusPage from '@renderer/pages/AccessStatusPage'
import PrincipalContent from '@renderer/pages/PrincipalContent'
import { ROUTES } from './routePaths'

function SessionLoadingScreen(): React.JSX.Element {
  return (
    <div className="flex h-screen w-full items-center justify-center bg-surface text-white">
      <div className="flex items-center gap-3 text-sm text-muted">
        <LoaderCircle size={20} className="animate-spin text-brand" />
        Verificando sesión...
      </div>
    </div>
  )
}

function PublicOnlyRoute({ children }: { children: React.JSX.Element }): React.JSX.Element {
  const { session, profile, loading } = useSession()
  if (loading) return <SessionLoadingScreen />
  if (session) {
    if (profile?.status === 'active') {
      return <Navigate to={ROUTES.DASHBOARD} replace />
    }
    return <Navigate to={ROUTES.ACCESS_STATUS} replace />
  }
  return children
}

function ProtectedRoute({
  children,
  requireActive = false
}: {
  children: React.JSX.Element
  requireActive?: boolean
}): React.JSX.Element {
  const { session, profile, loading } = useSession()
  if (loading) return <SessionLoadingScreen />
  if (!session) return <Navigate to={ROUTES.LOGIN} replace />

  if (requireActive && profile?.status !== 'active') {
    return <Navigate to={ROUTES.ACCESS_STATUS} replace />
  }
  return children
}

export default function AppRouter(): React.JSX.Element {
  return (
    <HashRouter>
      <SessionProvider>
        <Routes>
          <Route
            path={ROUTES.LOGIN}
            element={
              <PublicOnlyRoute>
                <Login />
              </PublicOnlyRoute>
            }
          />
          <Route
            path={ROUTES.ACCESS_STATUS}
            element={
              <ProtectedRoute>
                <AccessStatusPage />
              </ProtectedRoute>
            }
          />
          <Route
            path={ROUTES.DASHBOARD}
            element={
              <ProtectedRoute requireActive>
                <PrincipalContent />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to={ROUTES.LOGIN} replace />} />
        </Routes>
      </SessionProvider>
    </HashRouter>
  )
}
