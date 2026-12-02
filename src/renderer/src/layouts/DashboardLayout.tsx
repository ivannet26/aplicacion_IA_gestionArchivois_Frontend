import { Bell, LogOut, Moon, Search, Sun } from 'lucide-react'
import { useSession } from '@renderer/context/useSession'
import type {
  DashboardSectionId,
  ThemeMode,
  UserProfileData
} from '@renderer/types/dashboard.types'

interface DashboardLayoutProps {
  activeSection?: DashboardSectionId
  onSelectSection?: (section: DashboardSectionId) => void
  theme?: ThemeMode
  onToggleTheme?: () => void
  userProfile?: UserProfileData
  searchQuery?: string
  onSearchChange?: (q: string) => void
}

const SECTION_LABELS: Record<DashboardSectionId, string> = {
  inicio: 'Inicio',
  proyectos: 'Mis proyectos',
  documentos: 'Documentos',
  workspace: 'Workspace local',
  solicitudes: 'Solicitudes de acceso',
  asistente: 'Capri',
  herramientas: 'Herramientas personalizadas',
  historial: 'Historial de tareas',
  configuracion: 'Configuración',
  perfil: 'Perfil de usuario'
}

export default function DashboardLayout({
  activeSection = 'inicio',
  onSelectSection,
  theme = 'dark',
  onToggleTheme,
  userProfile,
  searchQuery = '',
  onSearchChange
}: DashboardLayoutProps): React.JSX.Element {
  const { signOut } = useSession()
  const isLight = theme === 'light'

  const initials =
    userProfile?.fullName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join('') || 'AD'

  return (
    <header
      className={`sticky top-0 z-20 flex h-[54px] shrink-0 items-center justify-between gap-4 border-b px-6 backdrop-blur-2xl ${
        isLight
          ? 'border-slate-200/90 bg-white/80 text-slate-900'
          : 'border-[var(--border-tonal)] bg-[var(--surface-l1)] text-slate-100'
      }`}
    >
      {/* Izquierda: Ruta Limpia */}
      <div className="flex items-center gap-2 text-xs">
        <button
          type="button"
          onClick={() => onSelectSection?.('inicio')}
          className={`tactile-btn cursor-pointer font-medium ${
            isLight
              ? 'text-slate-500 hover:text-slate-950'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          Workspace
        </button>
        <span className={isLight ? 'text-slate-300' : 'text-slate-600'}>/</span>
        <span className={`font-bold tracking-tight ${isLight ? 'text-slate-950' : 'text-white'}`}>
          {SECTION_LABELS[activeSection]}
        </span>
      </div>

      {/* Derecha: Buscador + Controles */}
      <div className="flex items-center gap-2">
        <div
          className={`flex w-56 items-center gap-2 rounded-full px-3.5 py-1.5 transition sm:w-64 lg:w-72 ${
            isLight
              ? 'vol-well-light text-slate-900'
              : 'vol-well-dark text-slate-100'
          }`}
        >
          <Search
            size={14}
            className={`shrink-0 ${isLight ? 'text-emerald-700' : 'text-emerald-400/80'}`}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange?.(e.target.value)}
            placeholder="Buscar proyectos o documentos..."
            className="w-full bg-transparent text-xs font-medium placeholder-slate-400 focus:outline-none"
          />
        </div>

        {/* Botón de Tema: SOLO Icono Sol/Luna */}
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
          {isLight ? <Moon size={15} strokeWidth={2.2} /> : <Sun size={15} strokeWidth={2.2} />}
        </button>

        {/* Solicitudes */}
        <button
          type="button"
          onClick={() => onSelectSection?.('solicitudes')}
          title="Solicitudes de acceso"
          className={`tactile-btn relative flex h-8.5 w-8.5 cursor-pointer items-center justify-center rounded-full ${
            isLight
              ? 'vol-pill-light text-slate-800'
              : 'vol-pill-dark text-slate-200'
          }`}
        >
          <Bell size={14.5} strokeWidth={2.1} />
          <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-emerald-400" />
        </button>

        {/* Perfil */}
        <button
          type="button"
          onClick={() => onSelectSection?.('perfil')}
          title="Perfil de usuario"
          className={`tactile-btn flex h-8.5 w-8.5 cursor-pointer items-center justify-center rounded-full text-[10.5px] font-bold ${
            isLight ? 'vol-soft-accent-light' : 'vol-soft-accent-dark'
          }`}
        >
          {userProfile?.avatarUrl ? (
            <img
              src={userProfile.avatarUrl}
              alt={userProfile.fullName}
              className="h-full w-full rounded-full object-cover"
            />
          ) : (
            <span>{initials}</span>
          )}
        </button>

        {/* Cerrar Sesión */}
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
  )
}
