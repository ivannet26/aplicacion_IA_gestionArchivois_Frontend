import {
  ArrowUpRight,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  FolderKanban,
  HardDrive,
  RefreshCw,
  ShieldCheck,
  X
} from 'lucide-react'
import JackelineHeroBanner from './JackelineHeroBanner'
import type {
  AIModelSettings,
  DashboardSectionId,
  ThemeMode
} from '@renderer/types/dashboard.types'
import type { ListAccessRequest } from '@renderer/types/access.types'
import HistoryAuditView from './HistoryAuditView'
import { useCallback, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  approveAccessRequest,
  getAccessRequest,
  rejectAccessRequest
} from '@renderer/services/accessService'

interface SectionPlaceholderViewProps {
  section: DashboardSectionId
  theme: ThemeMode
  aiSettings?: AIModelSettings
  onBackHome: () => void
  onPendingCountChange?: (count: number) => void
  canManageRoles?: boolean
}

export default function SectionPlaceholderView({
  section,
  theme,
  aiSettings,
  onBackHome,
  onPendingCountChange,
  canManageRoles = false
}: SectionPlaceholderViewProps): React.JSX.Element {
  const isLight = theme === 'light'

  // constantes para el area de solicitudes :v
  const [requests, setRequests] = useState<ListAccessRequest[]>([])
  const [selectedRequest, setSelectedRequest] = useState<ListAccessRequest | null>(null)
  const [loadingRequests, setLoadingRequests] = useState(false)
  const [processingRequestId, setProcessingRequestId] = useState<string | null>(null)
  const [rejectingRequestId, setRejectingRequestId] = useState<string | null>(null)
  const [rejectionReason, setRejectionReason] = useState('No cumple los requisitos de acceso.')
  const [requestError, setRequestError] = useState<string | null>(null)
  const [requestNotice, setRequestNotice] = useState<string | null>(null)

  const refreshRequests = useCallback(async (): Promise<void> => {
    setLoadingRequests(true)
    setRequestError(null)
    try {
      const pendingRequests = await getAccessRequest()
      setRequests(pendingRequests)
      onPendingCountChange?.(pendingRequests.length)
    } catch (error) {
      setRequestError(
        error instanceof Error ? error.message : 'No se pudieron cargar las solicitudes.'
      )
    } finally {
      setLoadingRequests(false)
    }
  }, [onPendingCountChange])

  useEffect(() => {
    if (section !== 'solicitudes') return
    let mounted = true
    getAccessRequest()
      .then((pendingRequests) => {
        if (!mounted) return
        setRequests(pendingRequests)
        onPendingCountChange?.(pendingRequests.length)
      })
      .catch((error: unknown) => {
        if (mounted) {
          setRequestError(
            error instanceof Error ? error.message : 'No se pudieron cargar las solicitudes.'
          )
        }
      })
      .finally(() => {
        if (mounted) setLoadingRequests(false)
      })
    return () => {
      mounted = false
    }
  }, [section, onPendingCountChange])

  const handleApprove = async (requestId: string): Promise<void> => {
    setProcessingRequestId(requestId)
    setRequestError(null)
    setRequestNotice(null)
    try {
      const result = await approveAccessRequest(requestId)
      setRequests((current) => current.filter((request) => request.id_request !== requestId))
      onPendingCountChange?.(Math.max(0, requests.length - 1))
      setRequestNotice(result.message)
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : 'No se pudo aprobar la solicitud.')
    } finally {
      setProcessingRequestId(null)
    }
  }

  const handleReject = async (requestId: string): Promise<void> => {
    const reason = rejectionReason.trim()
    if (reason.length < 3) {
      setRequestError('El motivo del rechazo debe tener al menos 3 caracteres.')
      return
    }

    setProcessingRequestId(requestId)
    setRequestError(null)
    setRequestNotice(null)
    try {
      const result = await rejectAccessRequest(requestId, reason.trim())
      setRequests((current) => current.filter((request) => request.id_request !== requestId))
      onPendingCountChange?.(Math.max(0, requests.length - 1))
      setRequestNotice(result.message)
      setRejectingRequestId(null)
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : 'No se pudo rechazar la solicitud.')
    } finally {
      setProcessingRequestId(null)
    }
  }

  const glassSurface = isLight ? 'vol-card-light' : 'vol-card-dark'
  const modalSurface = isLight
    ? 'vol-modal-light text-slate-900'
    : 'vol-modal-dark text-white'
  const dividerLine = isLight ? 'divide-slate-200/80' : 'divide-white/[0.05]'
  const rowHover = isLight ? 'hover:bg-slate-50/80' : 'hover:bg-[var(--surface-l2)]/55'
  const pillBtn = isLight
    ? 'vol-pill-light text-slate-700 hover:text-slate-950'
    : 'vol-pill-dark text-slate-200 hover:text-white'
  const accentBtn = isLight ? 'vol-accent-light' : 'vol-accent-dark'
  const softPill = isLight ? 'vol-soft-accent-light' : 'vol-soft-accent-dark'
  const dangerBtn = isLight ? 'vol-danger-light' : 'vol-danger-dark'

  if (section === 'solicitudes') {
    return (
      <div className="surface-enter mx-auto flex w-full max-w-[1280px] flex-col gap-5 pb-10">
        <div className="flex items-center justify-between gap-3">
          <h1
            className={`text-xl font-extrabold sm:text-2xl ${
              isLight ? 'text-slate-950' : 'text-white'
            }`}
          >
            Solicitudes de acceso
          </h1>
          <button
            type="button"
            onClick={() => void refreshRequests()}
            disabled={loadingRequests || processingRequestId !== null}
            className={`tactile-btn inline-flex cursor-pointer items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${pillBtn}`}
          >
            <RefreshCw size={14} className={loadingRequests ? 'animate-spin' : ''} />
            Actualizar
          </button>
        </div>

        {requestError && (
          <p
            role="alert"
            className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300"
          >
            {requestError}
          </p>
        )}
        {requestNotice && (
          <p
            role="status"
            className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300"
          >
            {requestNotice}
          </p>
        )}

        <div className={`divide-y overflow-hidden rounded-2xl ${glassSurface} ${dividerLine}`}>
          {loadingRequests && (
            <p className={`p-5 text-sm ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
              Cargando solicitudes…
            </p>
          )}
          {!loadingRequests && requests.length === 0 && !requestError && (
            <p className={`p-5 text-sm ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
              No hay solicitudes pendientes.
            </p>
          )}
          {requests.map((req) => (
            <div
              key={req.id_request}
              className={`flex flex-col justify-between gap-4 p-5 transition-colors md:flex-row md:items-center ${rowHover}`}
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    className={`text-sm font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}
                  >
                    {req.full_name}
                  </span>
                  <span
                    className={`flex items-center gap-1 text-[11px] font-medium ${
                      isLight ? 'text-slate-500' : 'text-slate-400'
                    }`}
                  >
                    <Clock size={12} /> {req.created_at}
                  </span>
                </div>
                <p
                  className={`text-xs font-semibold ${isLight ? 'text-emerald-700' : 'text-emerald-400'}`}
                >
                  {req.email}
                </p>
                <p className={`text-xs ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
                  “{req.message}”
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setSelectedRequest(req)}
                  aria-label={`Ver detalles de ${req.full_name}`}
                  title="Ver detalles del usuario"
                  className={`tactile-btn flex h-9 w-9 cursor-pointer items-center justify-center rounded-full ${pillBtn}`}
                >
                  <Eye size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => void handleApprove(req.id_request)}
                  disabled={processingRequestId !== null}
                  className={`tactile-btn flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold ${accentBtn}`}
                >
                  <Check size={14} />
                  <span>{processingRequestId === req.id_request ? 'Aprobando…' : 'Aprobar'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRequestError(null)
                    setRequestNotice(null)
                    setRejectionReason('No cumple los requisitos de acceso.')
                    setRejectingRequestId(req.id_request)
                  }}
                  disabled={processingRequestId !== null}
                  className={`tactile-btn flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold ${dangerBtn}`}
                >
                  <X size={14} />
                  <span>{processingRequestId === req.id_request ? 'Rechazando…' : 'Rechazar'}</span>
                </button>
              </div>
            </div>
          ))}
        </div>

        {selectedRequest &&
          createPortal(
            <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/65 px-4 py-6 backdrop-blur-sm">
              <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="access-request-details-title"
                className={`my-auto w-full max-w-lg rounded-2xl p-6 ${modalSurface}`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 id="access-request-details-title" className="text-base font-bold">
                      Detalle del usuario
                    </h2>
                    <p className={`mt-1 text-xs ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                      Información asociada a la solicitud pendiente.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedRequest(null)}
                    aria-label="Cerrar detalles"
                    className={`tactile-btn flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full ${pillBtn}`}
                  >
                    <X size={16} />
                  </button>
                </div>

                <dl className="mt-5 grid gap-4 text-sm">
                  <div>
                    <dt
                      className={`text-[10px] font-bold uppercase tracking-wider ${isLight ? 'text-slate-500' : 'text-slate-400'}`}
                    >
                      Nombre completo
                    </dt>
                    <dd className="mt-1 font-semibold">{selectedRequest.full_name}</dd>
                  </div>
                  <div>
                    <dt
                      className={`text-[10px] font-bold uppercase tracking-wider ${isLight ? 'text-slate-500' : 'text-slate-400'}`}
                    >
                      Correo electrónico
                    </dt>
                    <dd className="mt-1 break-all">{selectedRequest.email}</dd>
                  </div>
                  <div>
                    <dt
                      className={`text-[10px] font-bold uppercase tracking-wider ${isLight ? 'text-slate-500' : 'text-slate-400'}`}
                    >
                      ID de usuario
                    </dt>
                    <dd className="mt-1 break-all font-mono text-xs">{selectedRequest.user_id}</dd>
                  </div>
                  <div>
                    <dt
                      className={`text-[10px] font-bold uppercase tracking-wider ${isLight ? 'text-slate-500' : 'text-slate-400'}`}
                    >
                      Solicitud y fecha
                    </dt>
                    <dd className="mt-1 break-all font-mono text-xs">
                      {selectedRequest.id_request}
                    </dd>
                    <dd className="mt-1">
                      {new Date(selectedRequest.created_at).toLocaleString('es-PE', {
                        dateStyle: 'medium',
                        timeStyle: 'short'
                      })}
                    </dd>
                  </div>
                  <div>
                    <dt
                      className={`text-[10px] font-bold uppercase tracking-wider ${isLight ? 'text-slate-500' : 'text-slate-400'}`}
                    >
                      Motivo de acceso
                    </dt>
                    <dd
                      className={`mt-1.5 whitespace-pre-wrap rounded-[22px] p-3.5 text-xs ${
                        isLight ? 'vol-well-light' : 'vol-well-dark'
                      }`}
                    >
                      {selectedRequest.message}
                    </dd>
                  </div>
                </dl>
              </section>
            </div>,
            document.body
          )}

        {rejectingRequestId &&
          createPortal(
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 px-4 backdrop-blur-sm">
              <form
                role="dialog"
                aria-modal="true"
                aria-labelledby="reject-request-title"
                onSubmit={(event) => {
                  event.preventDefault()
                  void handleReject(rejectingRequestId)
                }}
                className={`w-full max-w-md rounded-2xl p-6 ${modalSurface}`}
              >
                <h2 id="reject-request-title" className="text-base font-bold">
                  Rechazar solicitud
                </h2>
                <p className={`mt-1 text-xs ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                  Indica el motivo que quedará registrado para esta solicitud.
                </p>
                <textarea
                  autoFocus
                  required
                  minLength={3}
                  maxLength={500}
                  rows={4}
                  value={rejectionReason}
                  onChange={(event) => setRejectionReason(event.target.value)}
                  className={`mt-4 w-full resize-none rounded-[22px] p-3.5 text-sm outline-none ${
                    isLight ? 'vol-well-light text-slate-900' : 'vol-well-dark text-white'
                  }`}
                />
                <div className="mt-5 flex justify-end gap-2.5">
                  <button
                    type="button"
                    disabled={processingRequestId !== null}
                    onClick={() => setRejectingRequestId(null)}
                    className={`tactile-btn cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold disabled:opacity-50 ${pillBtn}`}
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={processingRequestId !== null || rejectionReason.trim().length < 3}
                    className={`tactile-btn cursor-pointer rounded-full px-4 py-1.5 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-50 ${dangerBtn}`}
                  >
                    {processingRequestId === rejectingRequestId
                      ? 'Rechazando…'
                      : 'Confirmar rechazo'}
                  </button>
                </div>
              </form>
            </div>,
            document.body
          )}
      </div>
    )
  }

  if (section === 'proyectos') {
    const projects = [
      {
        id: 'p1',
        name: 'Proyecto Chagual',
        area: 'Ingeniería civil · 3 carpetas',
        role: 'Editor'
      },
      {
        id: 'p2',
        name: 'Expedientes Técnicos 2026',
        area: 'Documentación · 8 carpetas',
        role: 'Lector'
      },
      {
        id: 'p3',
        name: 'Mejoramiento Vial Puente Huallaga',
        area: 'Geotecnia · 5 carpetas',
        role: 'Editor'
      },
      {
        id: 'p4',
        name: 'Subestación Eléctrica Industrial Sur',
        area: 'Electromecánica · 4 carpetas',
        role: 'Editor'
      }
    ]

    return (
      <div className="surface-enter mx-auto flex w-full max-w-[1280px] flex-col gap-5 pb-10">
        <h1
          className={`text-xl font-extrabold sm:text-2xl ${
            isLight ? 'text-slate-950' : 'text-white'
          }`}
        >
          Mis proyectos
        </h1>

        <div className={`divide-y overflow-hidden rounded-2xl ${glassSurface} ${dividerLine}`}>
          {projects.map((proj) => (
            <div
              key={proj.id}
              className={`flex flex-col justify-between gap-4 p-5 transition-colors sm:flex-row sm:items-center ${rowHover}`}
            >
              <div className="flex items-center gap-3.5">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${softPill}`}
                >
                  <FolderKanban size={18} />
                </div>
                <div>
                  <h3 className={`text-sm font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                    {proj.name}
                  </h3>
                  <p className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                    {proj.area}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                    proj.role === 'Editor' ? softPill : pillBtn
                  }`}
                >
                  {proj.role}
                </span>
                <button
                  type="button"
                  className={`tactile-btn inline-flex cursor-pointer items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-bold ${pillBtn}`}
                >
                  <span>Abrir</span>
                  <ArrowUpRight size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (section === 'documentos') {
    const docs = [
      {
        id: 'd1',
        name: 'Memoria descriptiva.pdf',
        project: 'Proyecto Chagual / Anexo 11',
        size: '2.4 MB',
        ext: 'PDF'
      },
      {
        id: 'd2',
        name: 'Metrados_Estructuras_V2.xlsx',
        project: 'Proyecto Chagual / Anexo 11 / Costos',
        size: '1.8 MB',
        ext: 'XLSX'
      },
      {
        id: 'd3',
        name: 'Informe_Geotecnico_Preliminar.docx',
        project: 'Expedientes técnicos / Informes',
        size: '4.1 MB',
        ext: 'DOCX'
      }
    ]

    return (
      <div className="surface-enter mx-auto flex w-full max-w-[1280px] flex-col gap-5 pb-10">
        <h1
          className={`text-xl font-extrabold sm:text-2xl ${
            isLight ? 'text-slate-950' : 'text-white'
          }`}
        >
          Documentos
        </h1>

        <div className={`divide-y overflow-hidden rounded-2xl ${glassSurface} ${dividerLine}`}>
          {docs.map((doc) => (
            <div
              key={doc.id}
              className={`flex flex-wrap items-center justify-between gap-4 px-5 py-4 transition-colors ${rowHover}`}
            >
              <div className="flex items-center gap-3.5">
                <div
                  className={`font-mono flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[10px] font-extrabold ${
                    isLight ? 'vol-well-light text-slate-800' : 'vol-well-dark text-slate-200'
                  }`}
                >
                  {doc.ext}
                </div>
                <div>
                  <p className={`text-xs font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                    {doc.name}
                  </p>
                  <p className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                    {doc.project}
                  </p>
                </div>
              </div>

              <div className="tabular-data flex items-center gap-3 text-xs">
                <span className={isLight ? 'font-semibold text-slate-600' : 'text-slate-400'}>
                  {doc.size}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    className={`tactile-btn flex h-8 w-8 cursor-pointer items-center justify-center rounded-full ${pillBtn}`}
                    title="Descargar"
                  >
                    <Download size={14} />
                  </button>
                  <button
                    type="button"
                    className={`tactile-btn flex h-8 w-8 cursor-pointer items-center justify-center rounded-full ${pillBtn}`}
                    title="Abrir"
                  >
                    <ExternalLink size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (section === 'workspace') {
    const localFiles = [
      {
        name: 'Metrados_Estructuras_V2.xlsx',
        localPath: 'C:\\GM_Workspace\\Chagual\\Anexo_11\\Metrados_Estructuras_V2.xlsx',
        status: 'Sincronizado',
        icon: FileSpreadsheet
      },
      {
        name: 'Memoria descriptiva.pdf',
        localPath: 'C:\\GM_Workspace\\Chagual\\Anexo_11\\Memoria descriptiva.pdf',
        status: 'Disponible en disco',
        icon: FileText
      }
    ]

    return (
      <div className="surface-enter mx-auto flex w-full max-w-[1280px] flex-col gap-5 pb-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1
            className={`text-xl font-extrabold sm:text-2xl ${
              isLight ? 'text-slate-950' : 'text-white'
            }`}
          >
            Workspace local
          </h1>

          <button
            type="button"
            className={`tactile-btn flex cursor-pointer items-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold ${softPill}`}
          >
            <RefreshCw size={14} />
            <span>Sincronizar</span>
          </button>
        </div>

        <div className={`divide-y overflow-hidden rounded-2xl ${glassSurface} ${dividerLine}`}>
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
            <div className="flex items-center gap-3">
              <div className={`flex h-9 w-9 items-center justify-center rounded-full ${softPill}`}>
                <HardDrive size={17} />
              </div>
              <div>
                <p className={`text-xs font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                  Directorio local activo
                </p>
                <p
                  className={`font-mono text-[11px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}
                >
                  C:\GM_Workspace\Proyectos_Activos
                </p>
              </div>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${softPill}`}
            >
              <CheckCircle2 size={12} /> Conectado
            </span>
          </div>

          {localFiles.map((item) => {
            const Icon = item.icon
            return (
              <div
                key={item.localPath}
                className={`flex flex-wrap items-center justify-between gap-4 px-5 py-4 transition-colors ${rowHover}`}
              >
                <div className="flex items-center gap-3">
                  <Icon size={16} className={isLight ? 'text-slate-700' : 'text-emerald-400'} />
                  <div>
                    <p className={`text-xs font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                      {item.name}
                    </p>
                    <p
                      className={`font-mono text-[11px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}
                    >
                      {item.localPath}
                    </p>
                  </div>
                </div>
                <span
                  className={`text-xs font-semibold ${isLight ? 'text-emerald-700' : 'text-emerald-400'}`}
                >
                  {item.status}
                </span>
              </div>
            )
          })}
        </div>
      </div>
    )
  }

  if (section === 'asistente' && aiSettings) {
    return (
      <div className="surface-enter mx-auto flex w-full max-w-[1280px] flex-col gap-5 pb-10">
        <h1
          className={`text-xl font-extrabold sm:text-2xl ${
            isLight ? 'text-slate-950' : 'text-white'
          }`}
        >
          Capri
        </h1>
        <JackelineHeroBanner theme={theme} aiSettings={aiSettings} />
      </div>
    )
  }

  if (section === 'historial') {
    return <HistoryAuditView theme={theme} canManageRoles={canManageRoles} />
  }

  return (
    <div className="surface-enter mx-auto flex w-full max-w-[960px] flex-col items-center justify-center py-14 text-center">
      <div className={`flex w-full flex-col items-center rounded-2xl p-10 ${glassSurface}`}>
        <div className={`flex h-12 w-12 items-center justify-center rounded-full ${softPill}`}>
          <ShieldCheck size={24} />
        </div>
        <button
          type="button"
          onClick={onBackHome}
          className={`tactile-btn mt-5 cursor-pointer rounded-full px-5 py-2 text-xs font-bold ${accentBtn}`}
        >
          Volver al Inicio
        </button>
      </div>
    </div>
  )
}
