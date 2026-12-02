import { useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileText,
  Loader2,
  Lock,
  Mail,
  Send,
  ShieldAlert,
  User,
  X
} from 'lucide-react'
import { useSession } from '@renderer/context/useSession'
import type { AccessRequest, AccessRequestResponse } from '@renderer/types/access.types'
import type { ThemeMode } from '@renderer/types/dashboard.types'
import { submitAccessRequest } from '@renderer/services/accessService'

interface PendingApprovalProps {
  theme?: ThemeMode
}

export default function PendingApproval({
  theme = 'dark'
}: PendingApprovalProps): React.JSX.Element {
  const { profile, session, refreshProfile } = useSession()
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [modal, setModal] = useState(false)
  const [requestMessage, setRequestMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const isLight = theme === 'light'
  const fullName = profile?.full_name ?? 'Usuario'
  const email = profile?.email ?? session?.user.email ?? ''
  const userId = profile?.id ?? session?.user.id ?? ''

  const monolithFrame = isLight ? 'vol-card-light' : 'vol-card-dark'
  const dividerLine = isLight ? 'divide-slate-200/80' : 'divide-white/[0.05]'
  const hairlineBorder = isLight ? 'border-slate-200/80' : 'border-white/[0.05]'
  const accentBtn = isLight ? 'vol-accent-light' : 'vol-accent-dark'
  const pillBtn = isLight
    ? 'vol-pill-light text-slate-700 hover:text-slate-950'
    : 'vol-pill-dark text-slate-200 hover:text-white'

  function handleOpenModal(): void {
    setError(null)
    setSuccess(null)
    setModal(true)
  }

  function handleCloseModal(): void {
    if (submitting) return
    setModal(false)
    setError(null)
    setSuccess(null)
  }

  function handleCloseAndRefresh(): void {
    if (submitting) return
    setModal(false)
    setError(null)
    setSuccess(null)
    void refreshProfile()
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()
    if (submitting) return

    setError(null)
    setSuccess(null)
    setSubmitting(true)

    const requestPayload: AccessRequest = {
      email,
      full_name: fullName,
      requested_at: new Date().toISOString(),
      message: requestMessage.trim()
    }

    try {
      const response: AccessRequestResponse = await submitAccessRequest(requestPayload)
      setSuccess(response.message)
      setRequestMessage('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al enviar la solicitud')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <div
        className={`surface-enter relative divide-y overflow-hidden rounded-2xl ${monolithFrame} ${dividerLine}`}
      >
        {/* Bloque Superior: Estado y Saludo */}
        <div className="relative z-10 p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-bold tracking-wider uppercase ${
                isLight
                  ? 'border-amber-300 bg-amber-100 text-amber-900'
                  : 'border-amber-400/30 bg-amber-400/10 text-amber-300'
              }`}
            >
              <Clock size={14} className="shrink-0" />
              Pendiente de aprobación
            </span>

            <span
              className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                isLight ? 'text-slate-500' : 'text-slate-400'
              }`}
            >
              <ShieldAlert
                size={14}
                className={isLight ? 'text-amber-600' : 'text-amber-400/85'}
              />
              Acceso restringido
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
            Tu cuenta fue verificada correctamente. Para habilitar los módulos de proyectos,
            documentos y Capri, envía una breve justificación de ingreso al administrador.
          </p>
        </div>

        {/* Franja Intermedia: Datos de Cuenta con Hairlines (Sin cajas anidadas) */}
        <div
          className={`relative z-10 grid grid-cols-1 divide-y sm:grid-cols-3 sm:divide-x sm:divide-y-0 ${dividerLine}`}
        >
          <div className="px-6 py-4">
            <span
              className={`block text-[10px] font-bold tracking-[0.12em] uppercase ${
                isLight ? 'text-slate-400' : 'text-slate-400'
              }`}
            >
              Correo verificado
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

          <div className="px-6 py-4">
            <span
              className={`block text-[10px] font-bold tracking-[0.12em] uppercase ${
                isLight ? 'text-slate-400' : 'text-slate-400'
              }`}
            >
              Solicitud de ingreso
            </span>
            <p
              className={`mt-1 text-xs font-bold ${
                isLight ? 'text-amber-700' : 'text-amber-300'
              }`}
            >
              Sin enviar
            </p>
          </div>
        </div>

        {/* Pie de Acción */}
        <div className="relative z-10 flex flex-col items-center justify-between gap-4 px-6 py-5 sm:flex-row sm:px-8">
          <p className={`text-xs font-medium ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
            Completa el motivo de tu solicitud para que administración active tu perfil.
          </p>

          <button
            type="button"
            onClick={handleOpenModal}
            className={`tactile-btn inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold sm:w-auto ${accentBtn}`}
          >
            <FileText size={15} />
            <span>Realizar solicitud de aprobación</span>
          </button>
        </div>
      </div>

      {/* Modal Tonal Mate */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 backdrop-blur-md">
          <div
            className={`surface-enter relative w-full max-w-lg overflow-hidden rounded-[22px] p-6 sm:p-7 ${
              isLight ? 'vol-modal-light text-slate-900' : 'vol-modal-dark text-white'
            }`}
          >
            {submitting ? (
              <div className="relative z-10 flex flex-col items-center justify-center py-10 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full border border-emerald-500/30 bg-emerald-500/15">
                  <Loader2 size={30} className="animate-spin text-emerald-400" />
                </div>
                <h3 className="font-display mt-5 text-lg font-bold">Enviando solicitud...</h3>
                <p className={`mt-1.5 text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                  Registrando tu justificación en GM Ingenieros.
                </p>
              </div>
            ) : success ? (
              <div className="relative z-10 flex flex-col items-center justify-center py-6 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full border border-emerald-400/35 bg-emerald-500/15">
                  <CheckCircle2 size={34} className="text-emerald-400" />
                </div>

                <h3 className="font-display mt-4 text-xl font-bold">¡Solicitud registrada!</h3>
                <p
                  className={`mt-2 max-w-sm text-xs leading-relaxed ${
                    isLight ? 'text-slate-600' : 'text-slate-300'
                  }`}
                >
                  {success}
                </p>

                <button
                  type="button"
                  onClick={handleCloseAndRefresh}
                  className={`tactile-btn mt-6 inline-flex cursor-pointer items-center justify-center rounded-full px-6 py-2.5 text-xs font-bold ${accentBtn}`}
                >
                  Entendido
                </button>
              </div>
            ) : error ? (
              <div className="relative z-10 flex flex-col items-center justify-center py-6 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full border border-rose-400/35 bg-rose-500/15">
                  <AlertCircle size={34} className="text-rose-400" />
                </div>

                <h3 className="font-display mt-4 text-xl font-bold">No se pudo procesar</h3>
                <p
                  className={`mt-2 max-w-sm rounded-[22px] px-4 py-2.5 text-xs ${
                    isLight ? 'vol-danger-light' : 'vol-danger-dark'
                  }`}
                >
                  {error}
                </p>

                <div className="mt-6 flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleCloseModal}
                    className={`tactile-btn cursor-pointer rounded-full px-4 py-2 text-xs font-semibold ${pillBtn}`}
                  >
                    Cerrar
                  </button>
                  <button
                    type="button"
                    onClick={() => setError(null)}
                    className={`tactile-btn cursor-pointer rounded-full px-5 py-2 text-xs font-bold ${accentBtn}`}
                  >
                    Reintentar
                  </button>
                </div>
              </div>
            ) : (
              <div className="relative z-10">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="font-display text-lg font-bold">Solicitud de ingreso</h3>
                    <p className={`mt-0.5 text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                      Indica tu cargo o área para autorizar tu cuenta.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleCloseModal}
                    aria-label="Cerrar ventana"
                    className={`tactile-btn flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full ${pillBtn}`}
                  >
                    <X size={16} />
                  </button>
                </div>

                <form className="mt-5 flex flex-col gap-3.5" onSubmit={handleSubmit}>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 flex items-center justify-between text-[11px] font-bold">
                        <span>Nombre</span>
                        <Lock size={10} className="opacity-50" />
                      </label>
                      <div className="relative">
                        <User
                          size={14}
                          className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 opacity-40"
                        />
                        <input
                          type="text"
                          value={fullName}
                          disabled
                          className={`w-full cursor-not-allowed rounded-full py-2 pr-3.5 pl-9 text-xs opacity-80 ${
                            isLight
                              ? 'vol-track-light text-slate-500'
                              : 'vol-track-dark text-slate-400'
                          }`}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 flex items-center justify-between text-[11px] font-bold">
                        <span>Correo</span>
                        <Lock size={10} className="opacity-50" />
                      </label>
                      <div className="relative">
                        <Mail
                          size={14}
                          className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 opacity-40"
                        />
                        <input
                          type="email"
                          value={email}
                          disabled
                          className={`w-full cursor-not-allowed rounded-full py-2 pr-3.5 pl-9 text-xs opacity-80 ${
                            isLight
                              ? 'vol-track-light text-slate-500'
                              : 'vol-track-dark text-slate-400'
                          }`}
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="request-message" className="mb-1.5 block text-xs font-bold">
                      Motivo de la solicitud
                    </label>
                    <textarea
                      id="request-message"
                      value={requestMessage}
                      onChange={(e) => setRequestMessage(e.target.value)}
                      required
                      rows={4}
                      placeholder="Ej. Integrante del área de ingeniería civil asignado a revisión del Proyecto Chagual..."
                      className={`w-full resize-none rounded-[22px] p-3.5 text-xs transition focus:outline-none ${
                        isLight
                          ? 'vol-well-light text-slate-900 placeholder:text-slate-400'
                          : 'vol-well-dark text-white placeholder:text-slate-500'
                      }`}
                    />
                  </div>

                  <div
                    className={`mt-2 flex items-center justify-end gap-2.5 border-t pt-4 ${hairlineBorder}`}
                  >
                    <button
                      type="button"
                      onClick={handleCloseModal}
                      className={`tactile-btn cursor-pointer rounded-full px-4 py-2 text-xs font-semibold ${pillBtn}`}
                    >
                      Cancelar
                    </button>

                    <button
                      type="submit"
                      className={`tactile-btn inline-flex cursor-pointer items-center gap-1.5 rounded-full px-5 py-2 text-xs font-bold ${accentBtn}`}
                    >
                      <Send size={13.5} />
                      <span>Enviar solicitud</span>
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  )
}
