import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useSession } from '@renderer/context/useSession'
import RequestInReview from '@renderer/components/Login/RequestInReview'
import RequestRejected from '@renderer/components/Login/RequestRejected'
import PendingApproval from '@renderer/components/Login/PendingApproval'
import AccessLayout from '@renderer/layouts/AccessLayout'
import { ROUTES } from '@renderer/routes/routePaths'
import { loadAppearanceSettings } from '@renderer/services/clientSettingsStorage'
import type { ThemeMode } from '@renderer/types/dashboard.types'

export default function AccessStatusPage(): React.JSX.Element {
  const { profile, backendError, accessStatus } = useSession()
  const [theme, setTheme] = useState<ThemeMode>(() => loadAppearanceSettings().theme)

  const statusRequest = accessStatus?.status ?? ''
  const profileStatus = profile?.status ?? ''
  const isValidate = accessStatus?.has_request ?? false
  const isLight = theme === 'light'

  // Si el usuario ya está activo, va directo al dashboard
  if (profileStatus === 'active') {
    return <Navigate to={ROUTES.DASHBOARD} replace />
  }

  const isRejected = profileStatus === 'rejected' || statusRequest === 'rejected'
  const isInReview = !isRejected && isValidate === true && statusRequest === 'pending'

  return (
    <AccessLayout
      theme={theme}
      onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
    >
      {backendError && (
        <div
          className={`mb-5 rounded-[22px] px-4 py-3 text-xs font-semibold ${
            isLight ? 'vol-danger-light' : 'vol-danger-dark'
          }`}
        >
          {backendError}
        </div>
      )}

      {isRejected ? (
        <RequestRejected theme={theme} />
      ) : isInReview ? (
        <RequestInReview theme={theme} />
      ) : (
        <PendingApproval theme={theme} />
      )}
    </AccessLayout>
  )
}
