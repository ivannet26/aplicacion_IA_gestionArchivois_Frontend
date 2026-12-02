import {
  ArrowUpRight,
  CheckCircle2,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  FolderKanban,
  ShieldAlert,
  Sparkles
} from 'lucide-react'
import JackelineHeroBanner from './JackelineHeroBanner'
import type {
  ActivityRecord,
  AIModelSettings,
  DashboardSectionId,
  RecentDocumentItem,
  RecentProjectItem,
  ThemeMode,
  UserProfileData
} from '@renderer/types/dashboard.types'

interface HomeOverviewProps {
  theme: ThemeMode
  aiSettings: AIModelSettings
  userProfile: UserProfileData
  pendingRequestsCount: number
  onNavigate: (section: DashboardSectionId) => void
}

const RECENT_PROJECTS: RecentProjectItem[] = [
  {
    id: 'proj-chagual',
    name: 'Proyecto Chagual',
    category: 'Ingeniería civil',
    foldersCount: 3,
    lastAccessPath: 'Anexo 11 / Documentación',
    roleBadge: 'Editor',
    updatedAgo: 'Hace 20 min'
  },
  {
    id: 'proj-expedientes',
    name: 'Expedientes técnicos',
    category: 'Documentación',
    foldersCount: 8,
    lastAccessPath: 'Informes / Revisión técnica',
    roleBadge: 'Lector',
    updatedAgo: 'Hace 1 h'
  }
]

const RECENT_DOCUMENTS: RecentDocumentItem[] = [
  {
    id: 'doc-1',
    fileName: 'Memoria descriptiva.pdf',
    projectPath: 'Chagual / Anexo 11',
    sizeLabel: '2.4 MB',
    updatedAgo: 'Hace 20 min',
    fileType: 'pdf'
  },
  {
    id: 'doc-2',
    fileName: 'Metrados_Estructuras_V2.xlsx',
    projectPath: 'Chagual / Anexo 11 / Costos',
    sizeLabel: '1.8 MB',
    updatedAgo: 'Hace 45 min',
    fileType: 'xlsx'
  },
  {
    id: 'doc-3',
    fileName: 'Informe_Geotecnico_Preliminar.docx',
    projectPath: 'Expedientes técnicos / Informes',
    sizeLabel: '4.1 MB',
    updatedAgo: 'Hace 2 h',
    fileType: 'docx'
  }
]

const RECENT_ACTIVITY_TABLE: ActivityRecord[] = [
  {
    id: 'act-1',
    actividad: 'Acceso aprobado',
    hora: 'Hace 25 min',
    tipo: 'Acceso',
    descripcion: 'Anexo 11 · Proyecto Chagual',
    status: 'completed'
  },
  {
    id: 'act-2',
    actividad: 'Documento descargado',
    hora: 'Hace 52 min',
    tipo: 'Documento',
    descripcion: 'Memoria descriptiva.pdf',
    status: 'info'
  },
  {
    id: 'act-3',
    actividad: 'Revisión con Capri',
    hora: 'Hace 1 h',
    tipo: 'IA Capri',
    descripcion: 'Comparación de 2 documentos',
    status: 'info'
  },
  {
    id: 'act-4',
    actividad: 'Solicitud recibida',
    hora: 'Hace 2 h',
    tipo: 'Seguridad',
    descripcion: 'Ing. Carlos Mendoza · Anexo 04',
    status: 'warning'
  },
  {
    id: 'act-5',
    actividad: 'Sincronización local',
    hora: 'Hace 3 h',
    tipo: 'Documento',
    descripcion: 'Metrados_Estructuras_V2.xlsx',
    status: 'completed'
  }
]

export default function HomeOverview({
  theme,
  aiSettings,
  userProfile,
  pendingRequestsCount,
  onNavigate
}: HomeOverviewProps): React.JSX.Element {
  const isLight = theme === 'light'
  const firstName = userProfile.fullName.split(' ')[0] || 'Administrador'

  const monolithFrame = isLight ? 'vol-card-light' : 'vol-card-dark'
  const dividerLine = isLight ? 'divide-slate-200/80' : 'divide-white/[0.05]'
  const hairlineBorder = isLight ? 'border-slate-200/80' : 'border-white/[0.05]'
  const pillBtn = isLight
    ? 'vol-pill-light text-slate-700 hover:text-slate-950'
    : 'vol-pill-dark text-slate-200 hover:text-white'
  const softPill = isLight ? 'vol-soft-accent-light' : 'vol-soft-accent-dark'

  const telemetryItems = [
    {
      id: 'kpi-proyectos',
      label: 'Proyectos activos',
      value: '08',
      icon: FolderKanban,
      onClick: () => onNavigate('proyectos')
    },
    {
      id: 'kpi-documentos',
      label: 'Documentos',
      value: '248',
      icon: FileText,
      onClick: () => onNavigate('documentos')
    },
    {
      id: 'kpi-capri',
      label: 'Tareas con Capri',
      value: '16',
      icon: Sparkles,
      onClick: () => onNavigate('historial')
    },
    {
      id: 'kpi-solicitudes',
      label: 'Solicitudes',
      value: String(pendingRequestsCount),
      icon: ShieldAlert,
      onClick: () => onNavigate('solicitudes')
    }
  ]

  return (
    <div className="surface-enter mx-auto flex w-full max-w-[1360px] flex-col gap-5 pb-8">
      <h1
        className={`font-display text-xl font-bold tracking-[-0.03em] sm:text-2xl ${
          isLight ? 'text-slate-950' : 'text-white'
        }`}
      >
        Buen día, {firstName}.
      </h1>

      {/* MONOLITO 1: Escenario Capri + Telemetría */}
      <div className={`relative divide-y overflow-hidden rounded-2xl ${monolithFrame} ${dividerLine}`}>
        <JackelineHeroBanner theme={theme} aiSettings={aiSettings} embedded />

        <div
          className={`relative grid grid-cols-1 divide-y sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4 ${dividerLine}`}
        >
          {telemetryItems.map((kpi) => {
            const Icon = kpi.icon
            return (
              <button
                key={kpi.id}
                type="button"
                onClick={kpi.onClick}
                className={`tactile-btn group flex cursor-pointer items-center justify-between px-5 py-4 text-left ${
                  isLight ? 'hover:bg-slate-50/80' : 'hover:bg-[var(--surface-l2)]/60'
                }`}
              >
                <div>
                  <span
                    className={`block text-xs font-medium tracking-[-0.01em] ${
                      isLight ? 'text-slate-600' : 'text-slate-300'
                    }`}
                  >
                    {kpi.label}
                  </span>
                  <span
                    className={`font-display tabular-data mt-1 block text-[26px] leading-none font-bold tracking-[-0.03em] ${
                      isLight ? 'text-slate-950' : 'text-white'
                    }`}
                  >
                    {kpi.value}
                  </span>
                </div>

                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-transform duration-200 group-hover:scale-105 ${softPill}`}
                >
                  <Icon size={16} />
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {/* MONOLITO 2: Matriz Asimétrica */}
      <div
        className={`relative grid grid-cols-1 divide-y overflow-hidden rounded-2xl lg:grid-cols-12 lg:divide-x lg:divide-y-0 ${monolithFrame} ${dividerLine}`}
      >
        {/* IZQUIERDA (7 Columnas): Proyectos + Documentos */}
        <div className={`relative z-10 flex flex-col divide-y lg:col-span-7 ${dividerLine}`}>
          {/* Proyectos */}
          <div>
            <div className="flex items-center justify-between px-5 py-3.5">
              <h2 className={`text-sm font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                Retoma donde lo dejaste
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('proyectos')}
                className={`tactile-btn inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${pillBtn}`}
              >
                <span>Ver proyectos</span>
                <ArrowUpRight size={13} />
              </button>
            </div>

            <div
              className={`grid grid-cols-1 divide-y border-t sm:grid-cols-2 sm:divide-x sm:divide-y-0 ${dividerLine} ${hairlineBorder}`}
            >
              {RECENT_PROJECTS.map((project) => (
                <div
                  key={project.id}
                  onClick={() => onNavigate('proyectos')}
                  className={`group flex cursor-pointer items-center justify-between gap-3 p-5 transition-colors ${
                    isLight ? 'hover:bg-slate-50/80' : 'hover:bg-[var(--surface-l2)]/55'
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${softPill}`}
                    >
                      <FolderKanban size={17} />
                    </div>
                    <div>
                      <h3
                        className={`text-sm font-bold tracking-tight ${
                          isLight ? 'text-slate-950' : 'text-white'
                        }`}
                      >
                        {project.name}
                      </h3>
                      <p
                        className={`tabular-data mt-0.5 text-xs ${
                          isLight ? 'text-slate-500' : 'text-slate-400'
                        }`}
                      >
                        {project.category} · {project.foldersCount} carpetas
                      </p>
                    </div>
                  </div>

                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      project.roleBadge === 'Editor'
                        ? softPill
                        : isLight
                          ? 'vol-pill-light text-slate-700'
                          : 'vol-pill-dark text-slate-300'
                    }`}
                  >
                    {project.roleBadge}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Documentos */}
          <div className="flex-1">
            <div className="flex items-center justify-between px-5 py-3.5">
              <h2 className={`text-sm font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                Documentos recientes
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('documentos')}
                className={`tactile-btn inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${pillBtn}`}
              >
                <span>Ver todos</span>
                <ArrowUpRight size={13} />
              </button>
            </div>

            <div className={`divide-y border-t ${dividerLine} ${hairlineBorder}`}>
              {RECENT_DOCUMENTS.map((doc) => {
                const isExcel = doc.fileType === 'xlsx'
                return (
                  <div
                    key={doc.id}
                    className={`flex items-center justify-between gap-3 px-5 py-3.5 transition-colors ${
                      isLight ? 'hover:bg-slate-50/80' : 'hover:bg-[var(--surface-l2)]/55'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={`font-mono flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[10px] font-bold uppercase ${
                          isLight ? 'vol-well-light text-slate-700' : 'vol-well-dark text-slate-200'
                        }`}
                      >
                        {isExcel ? (
                          <FileSpreadsheet size={14} className="text-emerald-400" />
                        ) : (
                          doc.fileType
                        )}
                      </div>

                      <div className="min-w-0">
                        <p
                          className={`truncate text-[12.5px] font-semibold tracking-[-0.01em] ${
                            isLight ? 'text-slate-950' : 'text-white'
                          }`}
                        >
                          {doc.fileName}
                        </p>
                        <p
                          className={`truncate text-[11px] ${
                            isLight ? 'text-slate-500' : 'text-slate-400'
                          }`}
                        >
                          {doc.projectPath}
                        </p>
                      </div>
                    </div>

                    <div className="tabular-data flex items-center gap-3 text-xs">
                      <span
                        className={`font-mono text-[11px] ${
                          isLight ? 'font-semibold text-slate-600' : 'text-slate-400'
                        }`}
                      >
                        {doc.sizeLabel}
                      </span>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          title="Descargar"
                          className={`tactile-btn flex h-7 w-7 cursor-pointer items-center justify-center rounded-full ${pillBtn}`}
                        >
                          <Download size={13} />
                        </button>
                        <button
                          type="button"
                          title="Abrir"
                          className={`tactile-btn flex h-7 w-7 cursor-pointer items-center justify-center rounded-full ${pillBtn}`}
                        >
                          <ExternalLink size={13} />
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* DERECHA (5 Columnas): Tabla de Actividad Reciente */}
        <div className="relative z-10 flex flex-col justify-between lg:col-span-5">
          <div>
            <div className={`flex items-center justify-between border-b px-5 py-3.5 ${hairlineBorder}`}>
              <h2 className={`text-sm font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                Actividad reciente
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('historial')}
                className={`tactile-btn inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${pillBtn}`}
              >
                <span>Ver todo</span>
                <ArrowUpRight size={13} />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr
                    className={`border-b text-[10px] font-bold tracking-wider uppercase ${hairlineBorder} ${
                      isLight ? 'text-slate-500' : 'text-slate-400'
                    }`}
                  >
                    <th className="px-4 py-2.5">Actividad</th>
                    <th className="px-2.5 py-2.5">Tipo</th>
                    <th className="px-3 py-2.5">Descripción</th>
                    <th className="px-4 py-2.5 text-right">Hora</th>
                  </tr>
                </thead>
                <tbody className={`divide-y text-xs ${dividerLine}`}>
                  {RECENT_ACTIVITY_TABLE.map((row) => (
                    <tr
                      key={row.id}
                      className={`transition-colors ${
                        isLight ? 'hover:bg-slate-50/80' : 'hover:bg-[var(--surface-l2)]/55'
                      }`}
                    >
                      <td className="px-4 py-3 font-semibold whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <CheckCircle2
                            size={13.5}
                            className={`shrink-0 ${
                              row.status === 'completed'
                                ? isLight
                                  ? 'text-emerald-600'
                                  : 'text-emerald-400'
                                : row.status === 'warning'
                                  ? isLight
                                    ? 'text-amber-600'
                                    : 'text-amber-400'
                                  : isLight
                                    ? 'text-emerald-700'
                                    : 'text-emerald-400/70'
                            }`}
                          />
                          <span className={isLight ? 'text-slate-900' : 'text-slate-100'}>
                            {row.actividad}
                          </span>
                        </div>
                      </td>

                      <td className="px-2.5 py-3 whitespace-nowrap">
                        <span
                          className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            row.tipo === 'IA Capri'
                              ? isLight
                                ? 'border border-pink-200 bg-pink-50 text-pink-700'
                                : 'border border-pink-400/25 bg-pink-500/12 text-pink-300'
                              : softPill
                          }`}
                        >
                          {row.tipo}
                        </span>
                      </td>

                      <td
                        className={`max-w-[140px] truncate px-3 py-3 text-[11.5px] ${
                          isLight ? 'text-slate-600' : 'text-slate-300'
                        }`}
                        title={row.descripcion}
                      >
                        {row.descripcion}
                      </td>

                      <td
                        className={`tabular-data px-4 py-3 text-right text-[11px] whitespace-nowrap ${
                          isLight ? 'text-slate-500' : 'text-slate-400'
                        }`}
                      >
                        {row.hora}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
