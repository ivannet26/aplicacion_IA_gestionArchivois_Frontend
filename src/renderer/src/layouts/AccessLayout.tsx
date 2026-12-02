import { useState } from 'react'
import {
  Clock,
  FileText,
  FolderKanban,
  LayoutGrid,
  Lock,
  LogOut,
  Monitor,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Sun
} from 'lucide-react'
import { useSession } from '@renderer/context/useSession'
import logoGm from '@renderer/img/vertical_logo_sin_fondo.png'
import type { ThemeMode } from '@renderer/types/dashboard.types'

interface AccessLayoutProps {
  children: React.ReactNode
  theme?: ThemeMode
  onToggleTheme?: () => void
}

const LOCKED_ITEMS = [
  { id: 'inicio', label: 'Inicio', icon: LayoutGrid },
  { id: 'proyectos', label: 'Mis proyectos', icon: FolderKanban },
  { id: 'documentos', label: 'Documentos', icon: FileText },
  { id: 'workspace', label: 'Workspace local', icon: Monitor },
  { id: 'capri', label: 'Capri', icon: Sparkles }
]

export default function AccessLayout({
  children,
  theme = 'dark',
  onToggleTheme
}: AccessLayoutProps): React.JSX.Element {
  const { profile, session, accessStatus, refreshProfile, signOut } = useSession()
  const [refreshing, setRefreshing] = useState(false)

  const isLight = theme === 'light'
  const fullName = profile?.full_name || 'Usuario'
  const email = profile?.email || session?.user.email || ''
  const hasRequest = accessStatus?.has_request ?? false
  const requestStatus = accessStatus?.status ?? 'none'

  const initials =
    fullName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join('') || 'US'

  const statusLabel =
    profile?.status === 'rejected' || requestStatus === 'rejected'
      ? 'Acceso denegado'
      : hasRequest
        ? 'En revisión'
        : 'Pendiente de solicitud'

  async function handleRefresh(): Promise<void> {
    setRefreshing(true)
    try {
      await refreshProfile()
    } finally {
      setRefreshing(false)
    }
  }

  return (
    <div
      className={`relative flex h-screen w-full flex-col overflow-hidden select-none transition-colors duration-200 ${
        isLight ? 'bg-[#ecf3f0] text-slate-900' : 'bg-[var(--color-surface)] text-slate-100'
      }`}
    >
      {/* Capas de Blur Atmosférico integradas en el centro y atmósfera */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className={`absolute top-1/2 left-[56%] h-[540px] w-[680px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[135px] ${
            isLight ? 'bg-emerald-400/25' : 'bg-emerald-500/[0.22]'
          }`}
        />
        <div
          className={`absolute top-[38%] left-[36%] h-[420px] w-[460px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[150px] ${
            isLight ? 'bg-teal-400/20' : 'bg-emerald-600/[0.14]'
          }`}
        />
        <div
          className={`absolute right-[18%] bottom-[8%] h-[340px] w-[420px] rounded-full blur-[140px] ${
            isLight ? 'bg-emerald-300/20' : 'bg-teal-500/[0.10]'
          }`}
        />
      </div>

      {/* Barra superior de ventana Electron */}
      <div className="font-display relative z-30 flex h-10 shrink-0 items-center justify-between border-b border-[var(--border-tonal)] bg-[var(--surface-l1)] pr-44 pl-5 text-[10.5px] font-semibold tracking-[0.22em] text-slate-400 uppercase backdrop-blur-xl">
        <span>GM WORKSPACE</span>
      </div>

      {/* Contenedor Principal */}
      <div className="relative z-10 flex min-h-0 flex-1 overflow-hidden">
        <aside
          className={`relative z-20 flex h-full w-[244px] shrink-0 flex-col overflow-hidden border-r backdrop-blur-2xl select-none ${
            isLight
              ? 'border-slate-200/90 bg-white/80 text-slate-900'
              : 'border-[var(--border-tonal)] bg-[var(--surface-l1)] text-slate-100'
          }`}
        >
          <div
            className={`pointer-events-none absolute top-1/3 -right-16 h-56 w-56 rounded-full blur-[90px] ${
              isLight ? 'bg-emerald-400/18' : 'bg-emerald-500/[0.08]'
            }`}
          />

          {/* Cabecera con Logo GM */}
          <div className="relative z-10 flex flex-col items-center px-5 pt-5 pb-3">
            <div
              className={`flex w-full items-center justify-center rounded-2xl py-2.5 ${
                isLight ? 'bg-[#081014] shadow-xs' : 'bg-transparent'
              }`}
            >
              <img
                src={logoGm}
                alt="GM Ingenieros y Consultores"
                className="h-[62px] w-auto object-contain"
                draggable={false}
              />
            </div>
          </div>

          {/* Navegación de Estado de Acceso */}
          <nav className="relative z-10 flex flex-1 flex-col gap-7 overflow-y-auto px-3.5 py-2">
            <div>
              <p
                className={`mb-2.5 px-3 text-[10px] font-bold tracking-[0.14em] uppercase ${
                  isLight ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                Control de acceso
              </p>

              <div
                className={`flex w-full items-center justify-between rounded-full px-3.5 py-2 text-[13px] ${
                  isLight
                    ? 'vol-pill-light font-semibold text-slate-950'
                    : 'vol-pill-dark font-semibold text-white'
                }`}
              >
                <span className="flex items-center gap-3 whitespace-nowrap">
                  <ShieldCheck
                    size={16}
                    className={`shrink-0 ${isLight ? 'text-emerald-700' : 'text-emerald-400'}`}
                  />
                  <span>Estado de cuenta</span>
                </span>
                <Clock size={14} className="shrink-0 text-amber-400" />
              </div>
            </div>

            {/* Módulos bloqueados hasta aprobación */}
            <div>
              <p
                className={`mb-2.5 px-3 text-[10px] font-bold tracking-[0.14em] uppercase ${
                  isLight ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                Espacio de trabajo
              </p>

              <ul className="flex flex-col gap-2">
                {LOCKED_ITEMS.map((item) => {
                  const Icon = item.icon
                  return (
                    <li key={item.id}>
                      <div
                        title="Requiere aprobación del administrador"
                        className="flex w-full cursor-not-allowed items-center justify-between rounded-full border border-transparent px-3.5 py-2 text-[13px] text-slate-500 opacity-55"
                      >
                        <span className="flex items-center gap-3 whitespace-nowrap">
                          <Icon size={16} className="shrink-0" />
                          <span>{item.label}</span>
                        </span>
                        <Lock size={12.5} className="shrink-0 opacity-75" />
                      </div>
                    </li>
                  )
                })}
              </ul>
            </div>
          </nav>

          {/* Pie Estructural con Perfil */}
          <div
            className={`relative z-10 border-t px-3.5 py-3 ${
              isLight ? 'border-slate-200/80' : 'border-white/[0.05]'
            }`}
          >
            <div className="flex items-center gap-2.5 px-2">
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                  isLight ? 'vol-soft-accent-light' : 'vol-soft-accent-dark'
                }`}
              >
                {initials}
              </div>
              <div className="min-w-0 flex-1">
                <p
                  className={`truncate text-xs font-bold ${
                    isLight ? 'text-slate-900' : 'text-slate-100'
                  }`}
                >
                  {fullName}
                </p>
                <p
                  className={`truncate text-[11px] font-medium ${
                    isLight ? 'text-slate-500' : 'text-slate-400'
                  }`}
                  title={email}
                >
                  {statusLabel}
                </p>
              </div>
            </div>
          </div>
        </aside>

        {/* Columna Derecha: Header + Canvas Central */}
        <div className="relative z-10 flex min-w-0 flex-1 flex-col overflow-hidden">
          <header
            className={`sticky top-0 z-20 flex h-[54px] shrink-0 items-center justify-between gap-4 border-b px-6 backdrop-blur-2xl ${
              isLight
                ? 'border-slate-200/90 bg-white/80 text-slate-900'
                : 'border-[var(--border-tonal)] bg-[var(--surface-l1)] text-slate-100'
            }`}
          >
            {/* Ruta */}
            <div className="flex items-center gap-2 text-xs">
              <span className={`font-medium ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                Workspace
              </span>
              <span className={isLight ? 'text-slate-300' : 'text-slate-600'}>/</span>
              <span
                className={`font-bold tracking-tight ${isLight ? 'text-slate-950' : 'text-white'}`}
              >
                Validación de acceso
              </span>
            </div>

            {/* Acciones Superiores */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleRefresh}
                disabled={refreshing}
                className={`tactile-btn flex h-8.5 cursor-pointer items-center gap-2 rounded-full px-3.5 text-xs font-semibold disabled:opacity-50 ${
                  isLight ? 'vol-soft-accent-light' : 'vol-soft-accent-dark'
                }`}
              >
                <RefreshCw size={13.5} className={refreshing ? 'animate-spin' : ''} />
                <span>Actualizar estado</span>
              </button>

              {onToggleTheme && (
                <button
                  type="button"
                  onClick={onToggleTheme}
                  title={isLight ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro'}
                  aria-label="Cambiar tema visual"
                  className={`tactile-btn flex h-8.5 w-8.5 cursor-pointer items-center justify-center rounded-full ${
                    isLight
                      ? 'vol-pill-light text-slate-700'
                      : 'vol-pill-dark text-amber-300'
                  }`}
                >
                  {isLight ? (
                    <Moon size={15} strokeWidth={2.2} />
                  ) : (
                    <Sun size={15} strokeWidth={2.2} />
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={() => void signOut()}
                title="Cerrar sesión"
                className={`tactile-btn flex h-8.5 w-8.5 cursor-pointer items-center justify-center rounded-full ${
                  isLight ? 'vol-danger-light' : 'vol-danger-dark'
                }`}
              >
                <LogOut size={14.5} strokeWidth={2.1} />
              </button>
            </div>
          </header>

          <main className="flex flex-1 items-center justify-center overflow-y-auto px-6 py-8 lg:px-10">
            <div className="w-full max-w-[920px]">{children}</div>
          </main>
        </div>
      </div>
    </div>
  )
}
