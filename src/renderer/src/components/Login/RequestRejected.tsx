import { AlertOctagon, Ban, ShieldX } from 'lucide-react'
import { useSession } from '@renderer/context/useSession'
import type { ThemeMode } from '@renderer/types/dashboard.types'

interface RequestRejectedProps {
  theme?: ThemeMode
}

export default function RequestRejected({
  theme = 'dark'
}: RequestRejectedProps): React.JSX.Element {
  const { profile, session } = useSession()
  const isLight = theme === 'light'
  const fullName = profile?.full_name ?? 'Usuario'
  const email = profile?.email ?? session?.user.email ?? ''
  const userId = profile?.id ?? session?.user.id ?? ''

  const monolithFrame = isLight ? 'vol-card-light' : 'vol-card-dark'
  const dividerLine = isLight ? 'divide-slate-200/80' : 'divide-white/[0.05]'
  const dangerPill = isLight ? 'vol-danger-light' : 'vol-danger-dark'

  return (
    <div
      className={`surface-enter relative divide-y overflow-hidden rounded-2xl ${monolithFrame} ${dividerLine}`}
    >
      {/* Cabecera */}
      <div className="relative z-10 p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span
            className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px] font-bold tracking-wider uppercase ${dangerPill}`}
          >
            <ShieldX size={14} className="shrink-0" />
            Solicitud rechazada
          </span>

          <span
            className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
              isLight ? 'text-slate-500' : 'text-slate-400'
            }`}
          >
            <Ban size={14} className="text-rose-400" />
            Acceso denegado
          </span>
        </div>

        <h1
          className={`font-display mt-5 text-2xl font-bold tracking-[-0.03em] sm:text-3xl ${
            isLight ? 'text-slate-950' : 'text-white'
          }`}
        >
          Hola, {fullName}.
        </h1>
        <p
          className={`mt-2 max-w-2xl text-xs leading-relaxed sm:text-[13px] ${
            isLight ? 'text-slate-600' : 'text-slate-300'
          }`}
        >
          Tu solicitud de acceso a GM Ingenieros y Consultores fue revisada y no pudo ser aprobada
          por administración.
        </p>
      </div>

      {/* Aviso de contacto */}
      <div className="relative z-10 flex items-start gap-3.5 px-6 py-4 sm:px-8">
        <AlertOctagon size={18} className="mt-0.5 shrink-0 text-rose-400" />
        <p className={`text-xs leading-relaxed ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
          Si consideras que se trata de un error, comunícate con el ingeniero responsable de tu área
          indicando tu correo corporativo y tu ID de usuario.
        </p>
      </div>

      {/* Datos de Cuenta */}
      <div
        className={`relative z-10 grid grid-cols-1 divide-y sm:grid-cols-2 sm:divide-x sm:divide-y-0 ${dividerLine}`}
      >
        <div className="px-6 py-4">
          <span
            className={`block text-[10px] font-bold tracking-[0.12em] uppercase ${
              isLight ? 'text-slate-400' : 'text-slate-400'
            }`}
          >
            Correo registrado
          </span>
          <p
            className={`mt-1 truncate text-xs font-semibold ${
              isLight ? 'text-slate-900' : 'text-white'
            }`}
            title={email}
          >
            {email}
          </p>
        </div>

        <div className="px-6 py-4">
          <span
            className={`block text-[10px] font-bold tracking-[0.12em] uppercase ${
              isLight ? 'text-slate-400' : 'text-slate-400'
            }`}
          >
            ID de usuario
          </span>
          <p
            className={`font-mono tabular-data mt-1 truncate text-xs ${
              isLight ? 'text-slate-700' : 'text-slate-300'
            }`}
            title={userId}
          >
            {userId}
          </p>
        </div>
      </div>
    </div>
  )
}
