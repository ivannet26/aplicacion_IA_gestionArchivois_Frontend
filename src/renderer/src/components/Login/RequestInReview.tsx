import { CheckCircle2, Clock, Hourglass, ShieldCheck } from 'lucide-react'
import { useSession } from '@renderer/context/useSession'
import type { ThemeMode } from '@renderer/types/dashboard.types'

interface RequestInReviewProps {
  theme?: ThemeMode
}

export default function RequestInReview({
  theme = 'dark'
}: RequestInReviewProps): React.JSX.Element {
  const { profile, session } = useSession()
  const isLight = theme === 'light'
  const fullName = profile?.full_name ?? 'Usuario'
  const email = profile?.email ?? session?.user.email ?? ''
  const userId = profile?.id ?? session?.user.id ?? ''

  const monolithFrame = isLight ? 'vol-card-light' : 'vol-card-dark'
  const dividerLine = isLight ? 'divide-slate-200/80' : 'divide-white/[0.05]'
  const softPill = isLight ? 'vol-soft-accent-light' : 'vol-soft-accent-dark'

  return (
    <div
      className={`surface-enter relative divide-y overflow-hidden rounded-2xl ${monolithFrame} ${dividerLine}`}
    >
      {/* Cabecera y Mensaje Principal */}
      <div className="relative z-10 p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span
            className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px] font-bold tracking-wider uppercase ${softPill}`}
          >
            <Hourglass size={14} className="shrink-0 animate-pulse" />
            Solicitud en revisión
          </span>

          <span
            className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
              isLight ? 'text-slate-500' : 'text-slate-400'
            }`}
          >
            <ShieldCheck size={14} className={isLight ? 'text-emerald-600' : 'text-emerald-400'} />
            Justificación recibida
          </span>
        </div>

        <h1
          className={`font-display mt-5 text-2xl font-bold tracking-[-0.03em] sm:text-3xl ${
            isLight ? 'text-slate-950' : 'text-white'
          }`}
        >
          Recibimos tu solicitud, {fullName}.
        </h1>
        <p
          className={`mt-2 max-w-2xl text-xs leading-relaxed sm:text-[13px] ${
            isLight ? 'text-slate-600' : 'text-slate-300'
          }`}
        >
          Tu solicitud ya está en la bandeja del administrador. En cuanto sea aprobada y se te
          asigne tu rol, ingresarás automáticamente al workspace principal.
        </p>
      </div>

      {/* Línea de Progreso Estructural (3 Pasos con Hairlines) */}
      <div
        className={`relative z-10 grid grid-cols-1 divide-y sm:grid-cols-3 sm:divide-x sm:divide-y-0 ${dividerLine}`}
      >
        <div className="flex items-center gap-3.5 px-6 py-4">
          <CheckCircle2 size={18} className="shrink-0 text-emerald-400" />
          <div>
            <span className="block text-[10px] font-bold tracking-wider text-emerald-400 uppercase">
              Paso 01
            </span>
            <p
              className={`text-xs font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}
            >
              Cuenta verificada
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3.5 px-6 py-4">
          <CheckCircle2 size={18} className="shrink-0 text-emerald-400" />
          <div>
            <span className="block text-[10px] font-bold tracking-wider text-emerald-400 uppercase">
              Paso 02
            </span>
            <p
              className={`text-xs font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}
            >
              Solicitud enviada
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3.5 px-6 py-4">
          <Clock size={18} className="shrink-0 text-amber-400" />
          <div>
            <span className="block text-[10px] font-bold tracking-wider text-amber-400 uppercase">
              Paso 03
            </span>
            <p
              className={`text-xs font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}
            >
              Aprobación de administrador
            </p>
          </div>
        </div>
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
            ID de solicitante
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
