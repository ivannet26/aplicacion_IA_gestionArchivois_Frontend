import {
  ChevronRight,
  FileText,
  FolderKanban,
  History,
  LayoutGrid,
  Monitor,
  Settings,
  ShieldCheck,
  Sparkles,
  Wrench
} from 'lucide-react'
import logoGm from '@renderer/img/vertical_logo_sin_fondo.png'
import type {
  DashboardSectionId,
  ThemeMode,
  UserProfileData
} from '@renderer/types/dashboard.types'

interface SidebarProps {
  activeSection: DashboardSectionId
  onSelectSection: (section: DashboardSectionId) => void
  theme: ThemeMode
  userProfile: UserProfileData
  modulePermissions: string[]
  pendingRequestsCount?: number
  customToolsCount?: number
}

interface NavItem {
  id: DashboardSectionId
  label: string
  icon: React.ComponentType<{ size?: number; className?: string }>
  badge?: number
  isAi?: boolean
}

const WORKSPACE_ITEMS: NavItem[] = [
  { id: 'inicio', label: 'Inicio', icon: LayoutGrid },
  { id: 'proyectos', label: 'Mis proyectos', icon: FolderKanban },
  { id: 'documentos', label: 'Documentos', icon: FileText },
  { id: 'workspace', label: 'Workspace local', icon: Monitor },
  {
    id: 'solicitudes',
    label: 'Solicitudes de acceso',
    icon: ShieldCheck
  }
]

const AI_ITEMS: NavItem[] = [
  { id: 'asistente', label: 'Capri', icon: Sparkles, isAi: true },
  { id: 'herramientas', label: 'Herramientas', icon: Wrench },
  { id: 'historial', label: 'Historial y auditoría', icon: History }
]

export default function Sidebar({
  activeSection,
  onSelectSection,
  theme,
  userProfile,
  modulePermissions,
  pendingRequestsCount = 0,
  customToolsCount = 2
}: SidebarProps): React.JSX.Element {
  const isLight = theme === 'light'

  const initials =
    userProfile.fullName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join('') || 'AD'

  return (
    <aside
      className={`relative z-20 flex h-full w-[244px] shrink-0 flex-col overflow-hidden border-r backdrop-blur-2xl select-none ${
        isLight
          ? 'border-slate-200/90 bg-white/80 text-slate-900'
          : 'border-[var(--border-tonal)] bg-[var(--surface-l1)] text-slate-100'
      }`}
    >
      {/* Brillo sutil dentro del Sidebar */}
      <div
        className={`pointer-events-none absolute top-1/3 -right-16 h-56 w-56 rounded-full blur-[90px] ${
          isLight ? 'bg-emerald-400/18' : 'bg-emerald-500/[0.08]'
        }`}
      />

      {/* Cabecera Limpia con Logo GM (+10% de tamaño: de 56px a 62px) */}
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

      {/* Riel de Navegación Limpio */}
      <nav className="relative z-10 flex flex-1 flex-col gap-7 overflow-y-auto px-3.5 py-2">
        <div>
          <p
            className={`mb-2.5 px-3 text-[10px] font-bold tracking-[0.14em] uppercase ${
              isLight ? 'text-slate-400' : 'text-slate-500'
            }`}
          >
            Espacio de trabajo
          </p>

          <ul className="flex flex-col gap-2">
            {WORKSPACE_ITEMS.filter((item) => modulePermissions.includes(item.id)).map((item) => {
              const Icon = item.icon
              const isActive = activeSection === item.id
              const badgeValue = item.id === 'solicitudes' ? pendingRequestsCount : item.badge

              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => onSelectSection(item.id)}
                    className={`tactile-btn group flex w-full cursor-pointer items-center justify-between rounded-full border border-transparent px-3.5 py-2 text-[13px] ${
                      isActive
                        ? isLight
                          ? 'vol-pill-light font-semibold text-slate-950'
                          : 'vol-pill-dark font-semibold text-white'
                        : isLight
                          ? 'font-medium text-slate-600 hover:bg-slate-200/60 hover:text-slate-950'
                          : 'font-medium text-slate-400 hover:bg-[var(--surface-l2)] hover:text-slate-100'
                    }`}
                  >
                    <span className="flex items-center gap-3 text-left whitespace-nowrap">
                      <Icon
                        size={16}
                        className={`shrink-0 ${
                          isActive
                            ? isLight
                              ? 'text-emerald-700'
                              : 'text-emerald-400'
                            : isLight
                              ? 'text-slate-600 group-hover:text-emerald-700'
                              : 'text-slate-400 group-hover:text-emerald-400'
                        }`}
                      />
                      <span>{item.label}</span>
                    </span>

                    {badgeValue !== undefined && badgeValue > 0 && (
                      <span
                        className={`tabular-data rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          isActive
                            ? isLight
                              ? 'vol-accent-light'
                              : 'vol-accent-dark'
                            : isLight
                              ? 'vol-soft-accent-light'
                              : 'vol-soft-accent-dark'
                        }`}
                      >
                        {badgeValue}
                      </span>
                    )}
                  </button>
                </li>
              )
            })}
          </ul>
        </div>

        <div>
          <p
            className={`mb-2.5 px-3 text-[10px] font-bold tracking-[0.14em] uppercase ${
              isLight ? 'text-slate-400' : 'text-slate-500'
            }`}
          >
            Inteligencia artificial
          </p>

          <ul className="flex flex-col gap-2">
            {AI_ITEMS.filter((item) => modulePermissions.includes(item.id)).map((item) => {
              const Icon = item.icon
              const isActive = activeSection === item.id
              const badgeValue = item.id === 'herramientas' ? customToolsCount : item.badge

              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => onSelectSection(item.id)}
                    className={`tactile-btn group flex w-full cursor-pointer items-center justify-between rounded-full border border-transparent px-3.5 py-2 text-[13px] ${
                      isActive
                        ? isLight
                          ? 'vol-pill-light font-semibold text-slate-950'
                          : 'vol-pill-dark font-semibold text-white'
                        : isLight
                          ? 'font-medium text-slate-600 hover:bg-slate-200/60 hover:text-slate-950'
                          : 'font-medium text-slate-400 hover:bg-[var(--surface-l2)] hover:text-slate-100'
                    }`}
                  >
                    <span className="flex items-center gap-3 whitespace-nowrap">
                      <Icon
                        size={16}
                        className={
                          item.isAi
                            ? isActive
                              ? 'text-pink-400'
                              : isLight
                                ? 'text-pink-600'
                                : 'text-pink-400'
                            : isActive
                              ? isLight
                                ? 'text-emerald-700'
                                : 'text-emerald-400'
                              : isLight
                                ? 'text-slate-600 group-hover:text-emerald-700'
                                : 'text-slate-400 group-hover:text-emerald-400'
                        }
                      />
                      <span>{item.label}</span>
                    </span>

                    {badgeValue !== undefined && badgeValue > 0 && (
                      <span
                        className={`tabular-data rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          isActive
                            ? isLight
                              ? 'vol-accent-light'
                              : 'vol-accent-dark'
                            : isLight
                              ? 'vol-soft-accent-light'
                              : 'vol-soft-accent-dark'
                        }`}
                      >
                        {badgeValue}
                      </span>
                    )}
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      </nav>

      {/* Pie Estructural */}
      <div
        className={`relative z-10 flex flex-col divide-y border-t px-3.5 py-2.5 ${
          isLight
            ? 'divide-slate-200/80 border-slate-200/80'
            : 'divide-white/[0.05] border-white/[0.05]'
        }`}
      >
        {modulePermissions.includes('configuracion') && (
          <div className="pb-1.5">
            <button
              type="button"
              onClick={() => onSelectSection('configuracion')}
              className={`tactile-btn group flex w-full cursor-pointer items-center gap-3 rounded-full border border-transparent px-3.5 py-2 text-[13px] ${
                activeSection === 'configuracion'
                  ? isLight
                    ? 'vol-pill-light font-semibold text-slate-950'
                    : 'vol-pill-dark font-semibold text-white'
                  : isLight
                    ? 'font-medium text-slate-600 hover:bg-slate-200/60 hover:text-slate-950'
                    : 'font-medium text-slate-400 hover:bg-[var(--surface-l2)] hover:text-slate-100'
              }`}
            >
              <Settings
                size={16}
                className={`transition-transform duration-200 group-hover:rotate-45 ${
                  activeSection === 'configuracion'
                    ? isLight
                      ? 'text-emerald-700'
                      : 'text-emerald-400'
                    : isLight
                      ? 'text-slate-600'
                      : 'text-slate-400'
                }`}
              />
              <span>Configuración</span>
            </button>
          </div>
        )}

        <div className="pt-1.5">
          <button
            type="button"
            onClick={() => onSelectSection('perfil')}
            title="Configurar perfil de usuario"
            className={`tactile-btn group flex w-full cursor-pointer items-center justify-between rounded-full border border-transparent px-2.5 py-1.5 text-left ${
              activeSection === 'perfil'
                ? isLight
                  ? 'vol-pill-light'
                  : 'vol-pill-dark'
                : isLight
                  ? 'hover:bg-slate-200/50'
                  : 'hover:bg-[var(--surface-l2)]'
            }`}
          >
            <div className="flex min-w-0 items-center gap-2.5">
              {userProfile.avatarUrl ? (
                <img
                  src={userProfile.avatarUrl}
                  alt={userProfile.fullName}
                  className="h-8 w-8 shrink-0 rounded-full object-cover ring-1 ring-emerald-500/40"
                />
              ) : (
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                    isLight ? 'vol-soft-accent-light' : 'vol-soft-accent-dark'
                  }`}
                >
                  {initials}
                </div>
              )}
              <div className="min-w-0">
                <p
                  className={`truncate text-xs font-bold ${
                    isLight ? 'text-slate-900' : 'text-slate-100'
                  }`}
                >
                  {userProfile.fullName}
                </p>
                <p
                  className={`truncate text-[11px] font-medium ${
                    isLight ? 'text-slate-500' : 'text-slate-400'
                  }`}
                >
                  {userProfile.roleTitle}
                </p>
              </div>
            </div>

            <ChevronRight
              size={14}
              className={`shrink-0 transition-transform group-hover:translate-x-0.5 ${
                isLight ? 'text-slate-500' : 'text-slate-400'
              }`}
            />
          </button>
        </div>
      </div>
    </aside>
  )
}
