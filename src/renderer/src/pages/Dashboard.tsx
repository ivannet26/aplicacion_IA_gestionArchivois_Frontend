import { useSession } from '@renderer/context/useSession'
import RequestInReview from '../components/Login/RequestInReview'
import RequestRejected from '../components/Login/RequestRejected'
import {ROUTES} from '@renderer/routes/routePaths'
import PendingApproval from '@renderer/components/Login/PendingApproval'
import { Navigate} from 'react-router-dom'
export default function Dashboard(): React.JSX.Element {
  const { profile, backendError,accessStatus } = useSession()
  





  const statusRequest = accessStatus?.status ?? ''
  const profileStatus = profile?.status ?? ''
  const isValidate = accessStatus?.has_request ?? false

   



  return (
    <main className="flex min-h-screen w-full flex-col bg-surface px-2 pb-10 pt-12 text-white sm:px-5">
      <div className="mx-auto flex w-full max-w-full flex-1 flex-col">
      

        <section className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center py-8">
          {backendError && (
            <div className="vol-danger-dark mb-6 rounded-[22px] p-4 text-sm">
              {backendError}
            </div>
          )}

          {/* en caso sea rechazo */}
          {profileStatus === 'rejected' && statusRequest === 'rejected' && <RequestRejected />}

          {profileStatus === 'pending_approval' &&
            isValidate === true &&
            statusRequest === 'pending' && <RequestInReview />}

          {profileStatus === 'pending_approval' && isValidate === false && <PendingApproval />}

          {profileStatus === 'active' && <Navigate to={ROUTES.DASHBOARD} replace/>}
        </section>
      </div>
    </main>
  )
}
