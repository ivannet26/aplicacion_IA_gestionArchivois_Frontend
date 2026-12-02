import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  Eye,
  KeyRound,
  Pencil,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  ShieldAlert,
  UsersRound,
  SlidersHorizontal,
  X,
  XCircle
} from 'lucide-react'
import { createPortal } from 'react-dom'
import {
  getAccessDecisions,
  getDashboardModules,
  getAdminRoles,
  getAdminUsers,
  setRoleModules,
  setUserModules,
  setUserRoles
} from '@renderer/services/adminService'
import type {
  AccessDecisionRecord,
  AdminDashboardModule,
  AdminRoleRecord,
  AdminUserRecord
} from '@renderer/types/admin.types'
import type { ThemeMode } from '@renderer/types/dashboard.types'

type AuditTab = 'users' | 'decisions'
const AUDIT_PAGE_SIZE = 25

const formatDate = (value: string | null): string => {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString('es-PE', { dateStyle: 'medium', timeStyle: 'short' })
}

const statusLabel: Record<AdminUserRecord['status'], string> = {
  pending_approval: 'Pendiente',
  active: 'Activo',
  rejected: 'Rechazado',
  suspended: 'Suspendido'
}

const roleLabel: Record<string, string> = {
  admin: 'Administración',
  engineer: 'Ingeniería',
  viewer: 'Consulta'
}

interface HistoryAuditViewProps {
  theme: ThemeMode
  canManageRoles: boolean
}

export default function HistoryAuditView({
  theme,
  canManageRoles
}: HistoryAuditViewProps): React.JSX.Element {
  const isLight = theme === 'light'
  const [activeTab, setActiveTab] = useState<AuditTab>('users')
  const [users, setUsers] = useState<AdminUserRecord[]>([])
  const [decisions, setDecisions] = useState<AccessDecisionRecord[]>([])
  const [availableRoles, setAvailableRoles] = useState<AdminRoleRecord[]>([])
  const [availableModules, setAvailableModules] = useState<AdminDashboardModule[]>([])
  const [viewingUser, setViewingUser] = useState<AdminUserRecord | null>(null)
  const [editingUser, setEditingUser] = useState<AdminUserRecord | null>(null)
  const [draftRoles, setDraftRoles] = useState<string[]>([])
  const [draftUserModules, setDraftUserModules] = useState<string[]>([])
  const [userPermissionMode, setUserPermissionMode] = useState<'roles' | 'modules'>('roles')
  const [savingRoles, setSavingRoles] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [roleConfigOpen, setRoleConfigOpen] = useState(false)
  const [selectedRoleName, setSelectedRoleName] = useState('')
  const [draftModuleKeys, setDraftModuleKeys] = useState<string[]>([])
  const [savingModules, setSavingModules] = useState(false)
  const [loadingPermissionCatalog, setLoadingPermissionCatalog] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [page, setPage] = useState(1)

  const refresh = useCallback(async (): Promise<void> => {
    setLoading(true)
    setError(null)
    try {
      // Actualiza únicamente el apartado visible; no bloquea la vista
      // esperando consultas de pestañas que la persona todavía no abrió.
      if (activeTab === 'users') {
        setUsers(await getAdminUsers())
      } else {
        setDecisions(await getAccessDecisions())
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo cargar la administración.')
    } finally {
      setLoading(false)
    }
  }, [activeTab])

  useEffect(() => {
    let mounted = true
    // Cargar solo los datos de la pestaña seleccionada reduce solicitudes
    // iniciales y evita que una consulta lenta retrase el primer contenido.
    const loadSection = activeTab === 'users' ? getAdminUsers : getAccessDecisions
    loadSection()
      .then((rows) => {
        if (!mounted) return
        setError(null)
        if (activeTab === 'users') setUsers(rows as AdminUserRecord[])
        else setDecisions(rows as AccessDecisionRecord[])
      })
      .catch((cause: unknown) => {
        if (mounted) {
          setError(cause instanceof Error ? cause.message : 'No se pudo cargar la administración.')
        }
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [activeTab])

  const loadPermissionCatalog = async (): Promise<{
    roles: AdminRoleRecord[]
    modules: AdminDashboardModule[]
  }> => {
    if (!canManageRoles || (availableRoles.length && availableModules.length)) {
      return { roles: availableRoles, modules: availableModules }
    }
    setLoadingPermissionCatalog(true)
    setActionError(null)
    try {
      // Roles y módulos solo se necesitan al abrir un editor, así que no se
      // consultan durante la carga normal del directorio o del historial.
      const [roleRows, moduleRows] = await Promise.all([getAdminRoles(), getDashboardModules()])
      setAvailableRoles(roleRows)
      setAvailableModules(moduleRows)
      return { roles: roleRows, modules: moduleRows }
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : 'No se pudieron cargar los permisos.')
      throw cause
    } finally {
      setLoadingPermissionCatalog(false)
    }
  }

  const openRoleEditor = async (user: AdminUserRecord): Promise<void> => {
    try {
      await loadPermissionCatalog()
    } catch {
      return
    }
    setActionError(null)
    setNotice(null)
    setDraftRoles(user.roles.filter((role) => role !== 'super_admin'))
    setDraftUserModules(user.module_keys)
    setUserPermissionMode('roles')
    setEditingUser(user)
  }

  const saveRoles = async (): Promise<void> => {
    if (!editingUser) return
    setSavingRoles(true)
    setActionError(null)
    try {
      if (userPermissionMode === 'roles') {
        await setUserRoles(editingUser.id, draftRoles)
        setNotice(`Roles actualizados para ${editingUser.full_name}.`)
      } else {
        await setUserModules(editingUser.id, draftUserModules)
        setNotice(`Permisos personalizados guardados para ${editingUser.full_name}.`)
      }
      setEditingUser(null)
      await refresh()
    } catch (cause) {
      setActionError(
        cause instanceof Error ? cause.message : 'No se pudieron guardar los permisos.'
      )
    } finally {
      setSavingRoles(false)
    }
  }

  const openModuleConfigurator = async (): Promise<void> => {
    let catalog: { roles: AdminRoleRecord[]; modules: AdminDashboardModule[] }
    try {
      catalog = await loadPermissionCatalog()
    } catch {
      return
    }
    const firstRole = catalog.roles[0]
    if (!firstRole) return
    setSelectedRoleName(firstRole.name)
    setDraftModuleKeys(firstRole.module_keys)
    setActionError(null)
    setRoleConfigOpen(true)
  }

  const selectRoleToConfigure = (name: string): void => {
    setSelectedRoleName(name)
    setDraftModuleKeys(availableRoles.find((role) => role.name === name)?.module_keys ?? [])
  }

  const saveModuleConfiguration = async (): Promise<void> => {
    if (!selectedRoleName) return
    setSavingModules(true)
    setActionError(null)
    try {
      await setRoleModules(selectedRoleName, draftModuleKeys)
      setNotice(`Módulos actualizados para el rol ${selectedRoleName}.`)
      setRoleConfigOpen(false)
      // Invalidar el catálogo local para que el próximo editor lea el valor guardado.
      setAvailableRoles([])
      setAvailableModules([])
      await refresh()
    } catch (cause) {
      setActionError(
        cause instanceof Error ? cause.message : 'No se pudieron guardar los módulos del rol.'
      )
    } finally {
      setSavingModules(false)
    }
  }

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase()
    return users.filter(
      (user) =>
        (statusFilter === 'all' || user.status === statusFilter) &&
        [user.full_name, user.email ?? '', statusLabel[user.status], ...user.roles].some((value) =>
          value.toLowerCase().includes(query)
        )
    )
  }, [search, users, statusFilter])

  const filteredDecisions = useMemo(() => {
    const query = search.trim().toLowerCase()
    return decisions.filter(
      (decision) =>
        (statusFilter === 'all' || decision.status === statusFilter) &&
        [
          decision.full_name,
          decision.email ?? '',
          decision.status,
          decision.status === 'approved' ? 'aprobada' : 'rechazada',
          decision.reviewer_name ?? '',
          decision.message,
          decision.rejection_reason ?? ''
        ].some((value) => value.toLowerCase().includes(query))
    )
  }, [decisions, search, statusFilter])

  // Renderizar una página pequeña reduce nodos React, avatares y layout en listas grandes.
  const visibleUsers = useMemo(
    () => filteredUsers.slice((page - 1) * AUDIT_PAGE_SIZE, page * AUDIT_PAGE_SIZE),
    [filteredUsers, page]
  )
  const visibleDecisions = useMemo(
    () => filteredDecisions.slice((page - 1) * AUDIT_PAGE_SIZE, page * AUDIT_PAGE_SIZE),
    [filteredDecisions, page]
  )
  const activeResultCount = activeTab === 'users' ? filteredUsers.length : filteredDecisions.length
  const pageCount = Math.max(1, Math.ceil(activeResultCount / AUDIT_PAGE_SIZE))

  const panelClass = isLight ? 'vol-card-light' : 'vol-card-dark'
  const modalClass = isLight ? 'vol-modal-light text-slate-900' : 'vol-modal-dark text-white'
  const trackClass = isLight ? 'vol-track-light' : 'vol-track-dark'
  const wellClass = isLight ? 'vol-well-light' : 'vol-well-dark'
  const thumbClass = isLight ? 'vol-pill-light' : 'vol-pill-dark'
  const pillBtn = isLight
    ? 'vol-pill-light text-slate-700 hover:text-slate-950'
    : 'vol-pill-dark text-slate-200 hover:text-white'
  const accentBtn = isLight ? 'vol-accent-light' : 'vol-accent-dark'
  const softPill = isLight ? 'vol-soft-accent-light' : 'vol-soft-accent-dark'
  const dangerBtn = isLight ? 'vol-danger-light' : 'vol-danger-dark'
  const dividerLine = isLight ? 'divide-slate-200/80' : 'divide-white/[0.05]'
  const hairlineBorder = isLight ? 'border-slate-200/80' : 'border-white/[0.05]'
  const rowHover = isLight ? 'hover:bg-slate-50/80' : 'hover:bg-[var(--surface-l2)]/55'
  const optionClass = isLight
    ? 'bg-white text-slate-900'
    : 'bg-[var(--auth-input-bg)] text-slate-100'
  const mutedClass = isLight ? 'text-slate-500' : 'text-slate-400'
  const textClass = isLight ? 'text-slate-900' : 'text-white'
  const tabIndex = activeTab === 'decisions' ? 1 : 0
  const permModeIndex = userPermissionMode === 'modules' ? 1 : 0

  return (
    <section className="surface-enter mx-auto flex w-full max-w-[1280px] flex-col gap-5 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className={`mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] ${mutedClass}`}>
            Administración / Control de acceso
          </p>
          <h1
            className={`font-display text-2xl font-semibold tracking-tight sm:text-3xl ${textClass}`}
          >
            Historial y auditoría
          </h1>
          <p className={`mt-1 text-xs ${mutedClass}`}>
            Usuarios registrados y decisiones de acceso tomadas por administración.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void refresh()}
          disabled={loading}
          className={`tactile-btn inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold disabled:opacity-50 ${pillBtn}`}
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          Actualizar
        </button>
      </div>

      <div className={`flex flex-wrap items-center gap-2.5 rounded-2xl p-2.5 ${panelClass}`}>
        <div className={`relative grid grid-cols-2 rounded-full p-1 ${trackClass}`}>
          <span
            aria-hidden="true"
            className={`vol-segment-thumb ${thumbClass}`}
            style={{
              width: 'calc((100% - 8px) / 2)',
              transform: `translate3d(${tabIndex * 100}%, 0, 0)`
            }}
          />
          <button
            type="button"
            onClick={() => {
              setLoading(true)
              setActiveTab('users')
              setStatusFilter('all')
              setPage(1)
            }}
            aria-pressed={activeTab === 'users'}
            className={`relative z-10 flex cursor-pointer items-center justify-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold transition-[color,transform] duration-200 ease-[var(--ease-out)] active:scale-[0.98] ${
              activeTab === 'users'
                ? isLight
                  ? 'text-slate-950'
                  : 'text-white'
                : mutedClass
            }`}
          >
            <UsersRound size={14} /> Usuarios <span className="tabular-data">{users.length}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setLoading(true)
              setActiveTab('decisions')
              setStatusFilter('all')
              setPage(1)
            }}
            aria-pressed={activeTab === 'decisions'}
            className={`relative z-10 flex cursor-pointer items-center justify-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold transition-[color,transform] duration-200 ease-[var(--ease-out)] active:scale-[0.98] ${
              activeTab === 'decisions'
                ? isLight
                  ? 'text-slate-950'
                  : 'text-white'
                : mutedClass
            }`}
          >
            <ClipboardCheck size={14} /> Decisiones{' '}
            <span className="tabular-data">{decisions.length}</span>
          </button>
        </div>

        {canManageRoles && (
          <button
            type="button"
            onClick={() => void openModuleConfigurator()}
            disabled={loadingPermissionCatalog}
            className={`tactile-btn inline-flex cursor-pointer items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold ${softPill}`}
          >
            <SlidersHorizontal size={14} /> Permisos por rol
          </button>
        )}
        <div className="relative ml-auto min-w-[180px] flex-1 sm:max-w-xs">
          <Search
            size={15}
            className={`pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 ${mutedClass}`}
          />
          <input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              setPage(1)
            }}
            placeholder={
              activeTab === 'users' ? 'Buscar usuario, correo o rol…' : 'Buscar decisión o usuario…'
            }
            aria-label="Buscar en historial y auditoría"
            className={`w-full rounded-full py-2 pr-4 pl-9 text-xs outline-none ${wellClass} ${
              isLight
                ? 'text-slate-900 placeholder:text-slate-400'
                : 'text-white placeholder:text-slate-500'
            }`}
          />
        </div>
        <select
          aria-label="Filtrar por estado"
          value={statusFilter}
          onChange={(event) => {
            setStatusFilter(event.target.value)
            setPage(1)
          }}
          className={`rounded-full px-3.5 py-2 text-xs outline-none ${wellClass} ${
            isLight ? 'text-slate-700' : 'text-slate-200'
          }`}
        >
          <option value="all" className={optionClass}>
            Todos los estados
          </option>
          {activeTab === 'users' ? (
            Object.entries(statusLabel).map(([value, label]) => (
              <option key={value} value={value} className={optionClass}>
                {label}
              </option>
            ))
          ) : (
            <>
              <option value="approved" className={optionClass}>
                Aprobadas
              </option>
              <option value="rejected" className={optionClass}>
                Rechazadas
              </option>
            </>
          )}
        </select>
      </div>

      {error && (
        <p
          role="alert"
          className={`rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm ${isLight ? 'text-rose-800' : 'text-rose-300'}`}
        >
          {error}
        </p>
      )}

      <div className={`overflow-hidden rounded-2xl ${panelClass}`}>
        <div className={`flex items-center justify-between border-b px-5 py-4 ${hairlineBorder}`}>
          <h2 className={`text-sm font-semibold ${textClass}`}>
            {activeTab === 'users' ? 'Directorio de usuarios' : 'Registro de decisiones'}
          </h2>
          <span className={`text-xs tabular-nums ${mutedClass}`}>
            {loading
              ? 'Consultando…'
              : `${activeTab === 'users' ? filteredUsers.length : filteredDecisions.length} resultados`}
          </span>
        </div>
        {loading ? (
          <p className={`p-5 text-sm ${mutedClass}`}>Cargando datos de administración…</p>
        ) : activeTab === 'users' ? (
          filteredUsers.length ? (
            <div className={`divide-y ${dividerLine}`}>
              <div
                className={`hidden grid-cols-[minmax(0,1.5fr)_minmax(0,2fr)_auto] gap-6 px-5 py-3 text-[10px] font-semibold uppercase tracking-widest md:grid ${mutedClass}`}
              >
                <span>Usuario / Identidad</span>
                <span>Estado / Rol / Fecha de alta</span>
                <span>Acciones</span>
              </div>
              {visibleUsers.map((user) => (
                <article
                  key={user.id}
                  className={`grid gap-4 px-5 py-5 transition-colors md:grid-cols-[minmax(0,1.5fr)_minmax(0,2fr)_auto] md:items-center md:gap-6 ${rowHover}`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      aria-hidden="true"
                      className={`relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full text-xs font-semibold ${softPill}`}
                    >
                      {user.full_name
                        .split(' ')
                        .filter(Boolean)
                        .slice(0, 2)
                        .map((part) => part[0])
                        .join('')
                        .toUpperCase()}
                      {user.avatar_url && (
                        <img
                          src={user.avatar_url}
                          alt=""
                          loading="lazy"
                          className="absolute inset-0 h-full w-full object-cover"
                          onError={(event) => {
                            event.currentTarget.style.display = 'none'
                          }}
                        />
                      )}
                    </div>
                    <div className="min-w-0">
                      <h2 className={`truncate text-sm font-bold ${textClass}`}>
                        {user.full_name}
                      </h2>
                      <p className={`mt-1 truncate text-xs ${mutedClass}`}>
                        {user.email || 'Sin correo disponible'}
                      </p>
                      <p
                        title={user.id}
                        className={`mt-1 truncate font-mono text-[10px] ${mutedClass}`}
                      >
                        {user.id}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        user.status === 'active'
                          ? softPill
                          : user.status === 'pending_approval'
                            ? isLight
                              ? 'border border-amber-200 bg-amber-50 text-amber-800'
                              : 'border border-amber-400/25 bg-amber-500/12 text-amber-300'
                            : dangerBtn
                      }`}
                    >
                      {statusLabel[user.status]}
                    </span>
                    {user.roles.length ? (
                      user.roles.map((role) => (
                        <span
                          key={role}
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${pillBtn}`}
                        >
                          {role}
                        </span>
                      ))
                    ) : (
                      <span className={`text-[10px] ${mutedClass}`}>Sin rol asignado</span>
                    )}
                    <span className={`inline-flex items-center gap-1 text-[10px] ${mutedClass}`}>
                      <Clock3 size={12} /> Alta {formatDate(user.created_at)}
                    </span>
                  </div>
                  <div className="flex items-center justify-end gap-2">
                    {canManageRoles && (
                      <button
                        type="button"
                        onClick={() => setViewingUser(user)}
                        aria-label={`Ver detalles y permisos de ${user.full_name}`}
                        title="Ver detalles y permisos"
                        className={`tactile-btn inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full ${pillBtn}`}
                      >
                        <Eye size={15} />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void openRoleEditor(user)}
                      disabled={loadingPermissionCatalog}
                      aria-label={`Editar permisos de ${user.full_name}`}
                      title="Editar permisos"
                      className={`tactile-btn inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full ${accentBtn}`}
                    >
                      <Pencil size={14} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className={`p-5 text-sm ${mutedClass}`}>
              No hay usuarios que coincidan con la búsqueda.
            </p>
          )
        ) : filteredDecisions.length ? (
          <div className={`divide-y ${dividerLine}`}>
            {visibleDecisions.map((decision) => {
              const accepted = decision.status === 'approved'
              const DecisionIcon = accepted ? CheckCircle2 : XCircle
              return (
                <article key={decision.id_request} className="flex flex-col gap-4 px-5 py-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <DecisionIcon
                        size={18}
                        className={`mt-0.5 shrink-0 ${accepted ? (isLight ? 'text-emerald-700' : 'text-emerald-400') : isLight ? 'text-rose-700' : 'text-rose-400'}`}
                      />
                      <div className="min-w-0">
                        <h2 className={`text-sm font-bold ${textClass}`}>
                          {accepted ? 'Solicitud aprobada' : 'Solicitud rechazada'} ·{' '}
                          {decision.full_name}
                        </h2>
                        <p className={`mt-1 truncate text-xs ${mutedClass}`}>
                          {decision.email || 'Sin correo disponible'}
                        </p>
                      </div>
                    </div>
                    <span className={`text-xs ${mutedClass}`}>
                      {formatDate(decision.reviewed_at)}
                    </span>
                  </div>
                  <div className={`ml-8 grid gap-2 text-xs sm:grid-cols-2 ${mutedClass}`}>
                    <p>
                      Revisó:{' '}
                      <span className={textClass}>{decision.reviewer_name || 'Administrador'}</span>
                    </p>
                    <p>Enviada: {formatDate(decision.created_at)}</p>
                    <p className="sm:col-span-2">Motivo de solicitud: {decision.message || '—'}</p>
                    {!accepted && (
                      <p
                        className={`sm:col-span-2 inline-flex items-start gap-1.5 rounded-2xl border border-rose-500/20 bg-rose-500/8 p-3 ${isLight ? 'text-rose-800' : 'text-rose-300'}`}
                      >
                        <ShieldAlert size={13} className="mt-0.5 shrink-0" />
                        Motivo de rechazo: {decision.rejection_reason || 'No registrado'}
                      </p>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        ) : (
          <p className={`p-5 text-sm ${mutedClass}`}>
            {decisions.length
              ? 'No hay decisiones que coincidan con la búsqueda.'
              : 'Aún no hay solicitudes aprobadas o rechazadas.'}
          </p>
        )}
        {!loading && activeResultCount > AUDIT_PAGE_SIZE && (
          <nav
            aria-label="Paginación del historial"
            className={`flex items-center justify-between border-t px-5 py-3 ${hairlineBorder}`}
          >
            <span className={`text-xs ${mutedClass}`}>
              Página {page} de {pageCount} · {activeResultCount} resultados
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={page <= 1}
                className={`tactile-btn cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-40 ${pillBtn}`}
              >
                Anterior
              </button>
              <button
                type="button"
                onClick={() => setPage((current) => Math.min(pageCount, current + 1))}
                disabled={page >= pageCount}
                className={`tactile-btn cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-40 ${pillBtn}`}
              >
                Siguiente
              </button>
            </div>
          </nav>
        )}
      </div>

      {viewingUser &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/65 px-4 py-6 backdrop-blur-md transition-opacity duration-200"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setViewingUser(null)
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="admin-user-details-title"
              className={`surface-enter relative my-auto w-full max-w-xl overflow-hidden rounded-[22px] ${modalClass}`}
            >
              <header
                className={`relative flex items-start justify-between gap-4 border-b px-6 py-6 sm:px-7 ${hairlineBorder}`}
              >
                <div className="flex min-w-0 items-center gap-4">
                  <div
                    className={`relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full text-base font-bold ${softPill}`}
                  >
                    {viewingUser.full_name
                      .split(' ')
                      .filter(Boolean)
                      .slice(0, 2)
                      .map((part) => part[0])
                      .join('')
                      .toUpperCase()}
                    {viewingUser.avatar_url && (
                      <img
                        src={viewingUser.avatar_url}
                        alt=""
                        className="absolute inset-0 h-full w-full object-cover"
                        onError={(event) => {
                          event.currentTarget.style.display = 'none'
                        }}
                      />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p
                      className={`mb-1 text-[9px] font-bold uppercase tracking-[0.2em] ${isLight ? 'text-emerald-700' : 'text-emerald-300/80'}`}
                    >
                      Ficha de usuario
                    </p>
                    <h2
                      id="admin-user-details-title"
                      className="truncate text-lg font-semibold tracking-tight"
                    >
                      {viewingUser.full_name}
                    </h2>
                    <p className={`mt-1 truncate text-xs ${mutedClass}`}>
                      {viewingUser.email || 'Sin correo disponible'}
                    </p>
                    <span
                      className={`mt-2 inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                        viewingUser.status === 'active' ? softPill : dangerBtn
                      }`}
                    >
                      {statusLabel[viewingUser.status]}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setViewingUser(null)}
                  aria-label="Cerrar detalles"
                  className={`tactile-btn inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full ${pillBtn}`}
                >
                  <X size={15} />
                </button>
              </header>
              <div className="relative px-6 py-5 sm:px-7">
                <dl className={`divide-y overflow-hidden rounded-2xl ${wellClass} ${dividerLine}`}>
                  <div className={`grid grid-cols-1 divide-y sm:grid-cols-2 sm:divide-x sm:divide-y-0 ${dividerLine}`}>
                    <div className="p-4">
                      <dt
                        className={`text-[9px] font-bold uppercase tracking-[0.16em] ${mutedClass}`}
                      >
                        Fecha de registro
                      </dt>
                      <dd className="mt-1.5 text-xs font-medium">
                        {formatDate(viewingUser.created_at)}
                      </dd>
                    </div>
                    <div className="p-4">
                      <dt
                        className={`text-[9px] font-bold uppercase tracking-[0.16em] ${mutedClass}`}
                      >
                        Estado de cuenta
                      </dt>
                      <dd className="mt-1.5 text-xs font-medium">
                        {statusLabel[viewingUser.status]}
                      </dd>
                    </div>
                  </div>
                  <div className="p-4">
                    <dt
                      className={`text-[9px] font-bold uppercase tracking-[0.16em] ${mutedClass}`}
                    >
                      Identificador
                    </dt>
                    <dd className="mt-1.5 break-all font-mono text-[11px]">{viewingUser.id}</dd>
                  </div>
                  <div className="p-4">
                    <dt
                      className={`flex items-center gap-2 text-[9px] font-bold uppercase tracking-[0.16em] ${mutedClass}`}
                    >
                      <ShieldCheck size={13} /> Permisos y roles asignados
                    </dt>
                    <dd className="mt-3 flex flex-wrap gap-2">
                      {viewingUser.roles.length ? (
                        viewingUser.roles.map((role) => (
                          <span
                            key={role}
                            className={`rounded-full px-3 py-1 text-[11px] font-semibold ${softPill}`}
                          >
                            {roleLabel[role] ?? role}
                            <span className="ml-1 opacity-70">({role})</span>
                          </span>
                        ))
                      ) : (
                        <span className={mutedClass}>Sin permisos asignados</span>
                      )}
                    </dd>
                  </div>
                  <div className="p-4">
                    <dt
                      className={`text-[9px] font-bold uppercase tracking-[0.16em] ${mutedClass}`}
                    >
                      Módulos efectivos para esta cuenta
                    </dt>
                    <dd className="mt-3 flex flex-wrap gap-1.5">
                      {viewingUser.module_keys.map((moduleKey) => (
                        <span
                          key={moduleKey}
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-medium ${pillBtn}`}
                        >
                          {availableModules.find((module) => module.key === moduleKey)?.label ??
                            moduleKey}
                        </span>
                      ))}
                    </dd>
                  </div>
                </dl>
              </div>
              <footer className={`flex justify-end border-t px-6 py-4 sm:px-7 ${hairlineBorder}`}>
                <button
                  type="button"
                  onClick={() => {
                    setViewingUser(null)
                    void openRoleEditor(viewingUser)
                  }}
                  disabled={loadingPermissionCatalog}
                  className={`tactile-btn inline-flex cursor-pointer items-center gap-2 rounded-full px-4.5 py-2 text-xs font-bold ${accentBtn}`}
                >
                  <Pencil size={13} /> Editar permisos
                </button>
              </footer>
            </section>
          </div>,
          document.body
        )}

      {editingUser &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/65 px-4 py-6 backdrop-blur-md"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget && !savingRoles) setEditingUser(null)
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="edit-user-roles-title"
              className={`surface-enter relative my-auto w-full max-w-xl overflow-hidden rounded-[22px] ${modalClass}`}
            >
              <div
                className={`relative flex items-start justify-between gap-4 border-b px-6 py-6 sm:px-7 ${hairlineBorder}`}
              >
                <div>
                  <p
                    className={`text-[9px] font-bold uppercase tracking-[0.2em] ${isLight ? 'text-emerald-700' : 'text-emerald-300/80'}`}
                  >
                    Control de acceso
                  </p>
                  <h2
                    id="edit-user-roles-title"
                    className="mt-1.5 text-xl font-semibold tracking-tight"
                  >
                    Editar permisos
                  </h2>
                  <p className={`mt-1 text-xs ${mutedClass}`}>{editingUser.full_name}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  disabled={savingRoles}
                  aria-label="Cerrar edición de permisos"
                  className={`tactile-btn inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full disabled:opacity-50 ${pillBtn}`}
                >
                  <X size={15} />
                </button>
              </div>
              <div className="px-6 pt-5 sm:px-7">
                <div className={`relative grid grid-cols-2 rounded-full p-1 ${trackClass}`}>
                  <span
                    aria-hidden="true"
                    className={`vol-segment-thumb ${thumbClass}`}
                    style={{
                      width: 'calc((100% - 8px) / 2)',
                      transform: `translate3d(${permModeIndex * 100}%, 0, 0)`
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setUserPermissionMode('roles')}
                    aria-pressed={userPermissionMode === 'roles'}
                    className={`relative z-10 cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold transition-[color,transform] duration-200 ease-[var(--ease-out)] active:scale-[0.98] ${
                      userPermissionMode === 'roles'
                        ? isLight
                          ? 'text-slate-950'
                          : 'text-white'
                        : mutedClass
                    }`}
                  >
                    Roles asignados
                  </button>
                  <button
                    type="button"
                    onClick={() => setUserPermissionMode('modules')}
                    disabled={editingUser.roles.includes('super_admin')}
                    aria-pressed={userPermissionMode === 'modules'}
                    className={`relative z-10 cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold transition-[color,transform] duration-200 ease-[var(--ease-out)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 ${
                      userPermissionMode === 'modules'
                        ? isLight
                          ? 'text-slate-950'
                          : 'text-white'
                        : mutedClass
                    }`}
                  >
                    Solo este usuario
                  </button>
                </div>
                <p className={`mt-3 text-xs leading-relaxed ${mutedClass}`}>
                  {userPermissionMode === 'roles'
                    ? 'Los roles determinan el acceso compartido por todas las cuentas que los tengan.'
                    : 'Personaliza los módulos efectivos de esta cuenta. No modifica los permisos del rol ni los de otros usuarios.'}
                </p>
                {editingUser.roles.includes('super_admin') && (
                  <div
                    className={`mt-4 flex items-start gap-2.5 rounded-2xl border p-3.5 text-xs leading-relaxed ${isLight ? 'border-amber-200 bg-amber-50 text-amber-900' : 'border-amber-500/20 bg-amber-500/[0.07] text-amber-200'}`}
                  >
                    <ShieldCheck size={15} className="mt-0.5 shrink-0" />
                    El rol super_admin está protegido y no se puede modificar desde este panel.
                  </div>
                )}
                {userPermissionMode === 'roles' ? (
                  <div className={`mt-5 divide-y overflow-hidden rounded-2xl ${wellClass} ${dividerLine}`}>
                    <div className="flex items-center justify-between px-4 py-3">
                      <span
                        className={`text-[9px] font-bold uppercase tracking-[0.16em] ${mutedClass}`}
                      >
                        Roles disponibles
                      </span>
                      <span className={`text-[10px] tabular-nums ${mutedClass}`}>
                        {draftRoles.length} seleccionados
                      </span>
                    </div>
                    {availableRoles.map(({ name }) => (
                      <label
                        key={name}
                        className={`group flex cursor-pointer items-center justify-between gap-4 px-4 py-3.5 transition-colors ${rowHover}`}
                      >
                        <span>
                          <span className="block text-[13px] font-semibold">
                            {roleLabel[name] ?? name}
                          </span>
                          <span className={`mt-1 block font-mono text-[10px] ${mutedClass}`}>
                            {name}
                          </span>
                        </span>
                        <span className="relative flex h-5 w-5 shrink-0 items-center justify-center">
                          <input
                            type="checkbox"
                            checked={draftRoles.includes(name)}
                            onChange={(event) => {
                              const checked = event.target.checked
                              setDraftRoles((current) =>
                                checked
                                  ? [...current, name]
                                  : current.filter((role) => role !== name)
                              )
                            }}
                            className="peer absolute inset-0 h-full w-full cursor-pointer opacity-0"
                          />
                          <span
                            className={`flex h-[18px] w-[18px] items-center justify-center rounded-full border transition-[background-color,border-color,box-shadow] duration-150 peer-focus-visible:ring-2 peer-focus-visible:ring-emerald-400 peer-focus-visible:ring-offset-2 ${draftRoles.includes(name) ? 'border-emerald-500 bg-emerald-600 text-white' : isLight ? 'border-slate-300 bg-white text-transparent group-hover:border-emerald-500' : 'border-white/20 bg-white/[0.04] text-transparent group-hover:border-emerald-400/60'}`}
                          >
                            <CheckCircle2 size={12} strokeWidth={3} />
                          </span>
                        </span>
                      </label>
                    ))}
                    {availableRoles.length === 0 && (
                      <p className={`px-4 py-4 text-xs ${mutedClass}`}>
                        No hay roles editables configurados en Supabase.
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="mt-5">
                    <div
                      className={`mb-3 flex items-center justify-between rounded-2xl px-4 py-3 ${wellClass}`}
                    >
                      <span
                        className={`inline-flex items-center gap-2 text-xs font-semibold ${isLight ? 'text-emerald-900' : 'text-emerald-100'}`}
                      >
                        <KeyRound size={14} /> Acceso personal
                      </span>
                      <span className={`text-[10px] tabular-nums ${mutedClass}`}>
                        {draftUserModules.length} módulos
                      </span>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {availableModules.map((module) => {
                        const checked = draftUserModules.includes(module.key)
                        const fixed = module.key === 'inicio' || module.key === 'perfil'
                        return (
                          <label
                            key={module.key}
                            className={`group flex min-h-[50px] items-center justify-between gap-3 rounded-full px-4 py-2 transition-colors ${
                              checked ? softPill : wellClass
                            } ${fixed ? 'cursor-not-allowed opacity-75' : 'cursor-pointer'}`}
                          >
                            <span className="min-w-0 truncate text-xs font-semibold">
                              {module.label}
                              {fixed ? (
                                <span className={`ml-1 text-[9px] font-normal ${mutedClass}`}>
                                  (requerido)
                                </span>
                              ) : null}
                            </span>
                            <span className="relative flex h-5 w-5 shrink-0 items-center justify-center">
                              <input
                                type="checkbox"
                                checked={checked}
                                disabled={fixed}
                                onChange={(event) => {
                                  const enabled = event.target.checked
                                  setDraftUserModules((current) =>
                                    enabled
                                      ? [...current, module.key]
                                      : current.filter((key) => key !== module.key)
                                  )
                                }}
                                className="peer absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
                              />
                              <span
                                className={`flex h-[18px] w-[18px] items-center justify-center rounded-full border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-emerald-400 ${checked ? 'border-emerald-500 bg-emerald-600 text-white' : isLight ? 'border-slate-300 bg-white text-transparent' : 'border-white/20 bg-white/[0.04] text-transparent'}`}
                              >
                                <CheckCircle2 size={12} strokeWidth={3} />
                              </span>
                            </span>
                          </label>
                        )
                      })}
                    </div>
                    <p className={`mt-3 text-[10px] leading-relaxed ${mutedClass}`}>
                      El acceso personalizado prevalece sobre sus roles solo para este usuario.
                      Inicio y Perfil personal siempre permanecen habilitados.
                    </p>
                  </div>
                )}
              </div>
              {actionError && (
                <p
                  role="alert"
                  className={`mx-6 mt-4 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs sm:mx-7 ${isLight ? 'text-rose-800' : 'text-rose-300'}`}
                >
                  {actionError}
                </p>
              )}
              <footer
                className={`mt-6 flex justify-end gap-2.5 border-t px-6 py-4 sm:px-7 ${hairlineBorder}`}
              >
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  disabled={savingRoles}
                  className={`tactile-btn cursor-pointer rounded-full px-4 py-2 text-xs font-semibold disabled:opacity-50 ${pillBtn}`}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => void saveRoles()}
                  disabled={savingRoles}
                  className={`tactile-btn inline-flex cursor-pointer items-center gap-2 rounded-full px-4.5 py-2 text-xs font-bold disabled:opacity-50 ${accentBtn}`}
                >
                  <Save size={14} />{' '}
                  {savingRoles
                    ? 'Guardando…'
                    : userPermissionMode === 'roles'
                      ? 'Guardar roles'
                      : 'Guardar permisos personales'}
                </button>
              </footer>
            </section>
          </div>,
          document.body
        )}

      {roleConfigOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/65 px-4 py-6 backdrop-blur-md"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget && !savingModules) setRoleConfigOpen(false)
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="role-module-config-title"
              className={`surface-enter relative my-auto w-full max-w-2xl overflow-hidden rounded-[22px] ${modalClass}`}
            >
              <header
                className={`flex items-start justify-between gap-4 border-b px-6 py-6 sm:px-7 ${hairlineBorder}`}
              >
                <div>
                  <p
                    className={`text-[9px] font-bold uppercase tracking-[0.2em] ${isLight ? 'text-emerald-700' : 'text-emerald-300/80'}`}
                  >
                    Acceso modular
                  </p>
                  <h2
                    id="role-module-config-title"
                    className="mt-1.5 text-xl font-semibold tracking-tight"
                  >
                    Permisos por rol
                  </h2>
                  <p className={`mt-1 max-w-lg text-xs leading-relaxed ${mutedClass}`}>
                    Define qué módulos pueden abrir todas las cuentas que tengan el rol
                    seleccionado.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setRoleConfigOpen(false)}
                  disabled={savingModules}
                  aria-label="Cerrar configuración de módulos"
                  className={`tactile-btn inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full disabled:opacity-50 ${pillBtn}`}
                >
                  <X size={15} />
                </button>
              </header>
              <div className="px-6 py-5 sm:px-7">
                <label
                  className={`mb-2 block text-[9px] font-bold uppercase tracking-[0.16em] ${mutedClass}`}
                  htmlFor="role-module-select"
                >
                  Rol a configurar
                </label>
                <select
                  id="role-module-select"
                  value={selectedRoleName}
                  onChange={(event) => selectRoleToConfigure(event.target.value)}
                  className={`w-full rounded-full px-4 py-2.5 text-sm font-semibold outline-none ${wellClass} ${
                    isLight ? 'text-slate-900' : 'text-white'
                  }`}
                >
                  {availableRoles.map(({ name }) => (
                    <option key={name} value={name} className={optionClass}>
                      {roleLabel[name] ?? name} · {name}
                    </option>
                  ))}
                </select>
                <div
                  className={`mt-4 flex items-center justify-between rounded-2xl px-4 py-3 ${wellClass}`}
                >
                  <span
                    className={`inline-flex items-center gap-2 text-xs font-semibold ${isLight ? 'text-emerald-900' : 'text-emerald-100'}`}
                  >
                    <KeyRound size={14} /> Módulos habilitados
                  </span>
                  <span className={`text-[10px] tabular-nums ${mutedClass}`}>
                    {draftModuleKeys.length} de {availableModules.length}
                  </span>
                </div>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {availableModules.map((module) => {
                    const checked = draftModuleKeys.includes(module.key)
                    const fixed = module.key === 'inicio' || module.key === 'perfil'
                    return (
                      <label
                        key={module.key}
                        className={`group flex min-h-[54px] items-center justify-between gap-3 rounded-2xl px-4 py-2.5 transition-colors ${
                          checked ? softPill : wellClass
                        } ${fixed ? 'cursor-not-allowed opacity-75' : 'cursor-pointer'}`}
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-xs font-semibold">
                            {module.label}
                          </span>
                          <span className={`mt-1 block font-mono text-[9px] ${mutedClass}`}>
                            {module.key}
                            {fixed ? ' · requerido' : ''}
                          </span>
                        </span>
                        <span className="relative flex h-5 w-5 shrink-0 items-center justify-center">
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={fixed}
                            onChange={(event) => {
                              const enabled = event.target.checked
                              setDraftModuleKeys((current) =>
                                enabled
                                  ? [...current, module.key]
                                  : current.filter((key) => key !== module.key)
                              )
                            }}
                            className="peer absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
                          />
                          <span
                            className={`flex h-[18px] w-[18px] items-center justify-center rounded-full border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-emerald-400 ${checked ? 'border-emerald-500 bg-emerald-600 text-white' : isLight ? 'border-slate-300 bg-white text-transparent' : 'border-white/20 bg-white/[0.04] text-transparent'}`}
                          >
                            <CheckCircle2 size={12} strokeWidth={3} />
                          </span>
                        </span>
                      </label>
                    )
                  })}
                </div>
                <p className={`mt-3 text-[10px] leading-relaxed ${mutedClass}`}>
                  Las cuentas con varios roles suman los módulos permitidos por cada uno. Inicio y
                  Perfil personal se mantienen disponibles para evitar bloquear la cuenta.
                </p>
                {actionError && (
                  <p
                    role="alert"
                    className={`mt-4 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs ${isLight ? 'text-rose-800' : 'text-rose-300'}`}
                  >
                    {actionError}
                  </p>
                )}
              </div>
              <footer className={`flex justify-end gap-2.5 border-t px-6 py-4 sm:px-7 ${hairlineBorder}`}>
                <button
                  type="button"
                  onClick={() => setRoleConfigOpen(false)}
                  disabled={savingModules}
                  className={`tactile-btn cursor-pointer rounded-full px-4 py-2 text-xs font-semibold disabled:opacity-50 ${pillBtn}`}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => void saveModuleConfiguration()}
                  disabled={savingModules || !selectedRoleName}
                  className={`tactile-btn inline-flex cursor-pointer items-center gap-2 rounded-full px-4.5 py-2 text-xs font-bold disabled:opacity-50 ${accentBtn}`}
                >
                  <Save size={14} /> {savingModules ? 'Guardando…' : 'Guardar módulos'}
                </button>
              </footer>
            </section>
          </div>,
          document.body
        )}

      {notice && (
        <p
          role="status"
          className={`fixed right-6 bottom-6 z-40 rounded-full px-4.5 py-2.5 text-xs font-semibold shadow-xl ${softPill}`}
        >
          {notice}
        </p>
      )}
      <p className={`text-[11px] ${mutedClass}`}>
        Este panel cubre usuarios y decisiones de ingreso guardadas en el módulo de autenticación.
        No incluye auditoría de Drive, herramientas o IA.
      </p>
    </section>
  )
}
