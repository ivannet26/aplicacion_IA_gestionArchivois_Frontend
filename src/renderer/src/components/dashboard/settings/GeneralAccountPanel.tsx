import { useEffect, useRef, useState } from 'react'
import { useSession } from '@renderer/context/useSession'
import SettingsSwitch from './SettingsSwitch'
import type { GeneralClientSettings, ThemeMode } from '@renderer/types/dashboard.types'

const FALLBACK_MODELS_DIR = 'C:\\Users\\Public\\GM_Workspace\\models'

interface GeneralAccountPanelProps {
  theme: ThemeMode
  generalSettings: GeneralClientSettings
  onUpdateGeneralSettings: (next: GeneralClientSettings) => void
  onNavigateProfile?: () => void
  onNotify?: (message: string) => void
}

export default function GeneralAccountPanel({
  theme,
  generalSettings,
  onUpdateGeneralSettings,
  onNavigateProfile,
  onNotify
}: GeneralAccountPanelProps): React.JSX.Element {
  const { profile, session, signOut } = useSession()
  const [resolvedFallbackPath, setResolvedFallbackPath] = useState('')
  const hasAttemptedDefaultPathRef = useRef(false)
  const isLight = theme === 'light'

  useEffect(() => {
    if (hasAttemptedDefaultPathRef.current || generalSettings.modelsStoragePath) return
    hasAttemptedDefaultPathRef.current = true

    let active = true
    let completed = false
    const bridge = window.localAiBridge

    const resolveDefaultPath = async (): Promise<void> => {
      try {
        if (!bridge) {
          await Promise.resolve()
          if (active) setResolvedFallbackPath(FALLBACK_MODELS_DIR)
          completed = true
          return
        }

        const osDir = await bridge.getDefaultDirectory()
        if (!active) return
        completed = true
        if (osDir) {
          onUpdateGeneralSettings({ ...generalSettings, modelsStoragePath: osDir })
        } else {
          setResolvedFallbackPath(FALLBACK_MODELS_DIR)
        }
      } catch {
        completed = true
        if (active) setResolvedFallbackPath(FALLBACK_MODELS_DIR)
      }
    }

    void resolveDefaultPath()

    return () => {
      active = false
      if (!completed) {
        hasAttemptedDefaultPathRef.current = false
      }
    }
  }, [generalSettings, onUpdateGeneralSettings])

  const dividerColor = isLight ? 'divide-slate-200' : 'divide-white/[0.07]'
  const primaryText = isLight ? 'text-slate-900' : 'text-slate-100'
  const subLabel = isLight ? 'text-slate-500' : 'text-slate-400'
  const inputSurface = isLight
    ? 'vol-well-light text-slate-900'
    : 'vol-well-dark text-slate-100'

  const fullName = profile?.full_name || 'Usuario GM'
  const email = profile?.email || session?.user.email || 'sin-correo@gmingenieros.com'
  const rolesLabel = profile?.roles?.length ? profile.roles.join(', ') : 'viewer'

  async function handleBrowseModelsDirectory(): Promise<void> {
    const bridge = window.localAiBridge
    if (!bridge) {
      onNotify?.('El selector nativo solo está disponible dentro de Electron.')
      return
    }

    try {
      const selected = await bridge.selectDirectory(
        generalSettings.modelsStoragePath || resolvedFallbackPath
      )
      if (selected) {
        onUpdateGeneralSettings({ ...generalSettings, modelsStoragePath: selected })
      }
    } catch {
      onNotify?.(
        'Reiniciá el proceso de Electron (npm run dev) para activar el selector nativo de carpetas.'
      )
    }
  }

  return (
    <div className={`flex flex-col divide-y ${dividerColor}`}>
      {/* 1. Cuenta activa */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className={`text-sm font-semibold sm:text-[15px] ${primaryText}`}>{fullName}</h2>
            <span
              className={`font-mono rounded-md px-2 py-0.5 text-[11px] font-medium uppercase ${
                isLight ? 'bg-slate-100 text-slate-600' : 'bg-white/[0.07] text-slate-300'
              }`}
            >
              {rolesLabel}
            </span>
          </div>
          <p className={`font-mono mt-0.5 truncate text-xs sm:text-[13px] ${subLabel}`}>{email}</p>
        </div>

        <div className="flex items-center gap-2.5">
          {onNavigateProfile && (
            <button
              type="button"
              onClick={onNavigateProfile}
              className={`tactile-btn cursor-pointer rounded-full px-4 py-1.5 text-xs font-medium sm:text-sm ${
                isLight
                  ? 'vol-pill-light text-slate-700 hover:text-slate-950'
                  : 'vol-pill-dark text-slate-200 hover:text-white'
              }`}
            >
              Perfil
            </button>
          )}

          <button
            type="button"
            onClick={() => void signOut()}
            className={`tactile-btn cursor-pointer rounded-full border px-4 py-1.5 text-xs font-medium transition-colors sm:text-sm ${
              isLight
                ? 'border-rose-200 bg-gradient-to-b from-rose-50 to-rose-100/80 text-rose-700 shadow-[inset_0_1px_0_#ffffff,0_1px_3px_rgba(15,23,42,0.06)] hover:from-rose-100 hover:to-rose-200/70'
                : 'border-rose-500/30 bg-gradient-to-b from-rose-500/20 to-rose-600/10 text-rose-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.14),inset_0_-1px_0_rgba(0,0,0,0.3),0_2px_4px_rgba(0,0,0,0.32)] hover:from-rose-500/28 hover:to-rose-600/15'
            }`}
          >
            Cerrar sesión
          </button>
        </div>
      </div>

      {/* 2. Inicio automático */}
      <div className="flex items-center justify-between gap-4 px-6 py-5">
        <div>
          <p className={`text-sm font-semibold sm:text-[15px] ${primaryText}`}>
            Iniciar servidor local al arrancar
          </p>
          <p className={`mt-0.5 text-xs sm:text-[13px] ${subLabel}`}>
            Mantiene Qwen 3.5 listo en segundo plano
          </p>
        </div>
        <SettingsSwitch
          checked={generalSettings.autoStartLocalModel}
          onChange={(next) =>
            onUpdateGeneralSettings({ ...generalSettings, autoStartLocalModel: next })
          }
          isLight={isLight}
          label="Iniciar servidor local al arrancar"
        />
      </div>

      {/* 3. Confirmación de seguridad */}
      <div className="flex items-center justify-between gap-4 px-6 py-5">
        <div>
          <p className={`text-sm font-semibold sm:text-[15px] ${primaryText}`}>
            Confirmar antes de ejecutar herramientas
          </p>
          <p className={`mt-0.5 text-xs sm:text-[13px] ${subLabel}`}>
            Solicita aprobación para Drive y AutoLISP
          </p>
        </div>
        <SettingsSwitch
          checked={generalSettings.confirmBeforeToolExec}
          onChange={(next) =>
            onUpdateGeneralSettings({ ...generalSettings, confirmBeforeToolExec: next })
          }
          isLight={isLight}
          label="Confirmar antes de ejecutar herramientas"
        />
      </div>

      {/* 4. Almacenamiento local */}
      <div className="flex flex-col gap-2.5 px-6 py-5">
        <label
          htmlFor="models-storage-path"
          className={`text-sm font-semibold sm:text-[15px] ${primaryText}`}
        >
          Directorio de modelos (.gguf)
        </label>
        <div className="flex items-center gap-2.5">
          <input
            id="models-storage-path"
            type="text"
            value={generalSettings.modelsStoragePath || resolvedFallbackPath}
            onChange={(e) => {
              if (resolvedFallbackPath) setResolvedFallbackPath('')
              onUpdateGeneralSettings({ ...generalSettings, modelsStoragePath: e.target.value })
            }}
            placeholder="Cargando ruta del sistema..."
            className={`font-mono flex-1 rounded-full px-4 py-1.5 text-xs focus:outline-none sm:text-sm ${inputSurface}`}
          />
          <button
            type="button"
            onClick={() => void handleBrowseModelsDirectory()}
            className={`tactile-btn shrink-0 cursor-pointer rounded-full px-4 py-1.5 text-xs font-medium sm:text-sm ${
              isLight
                ? 'vol-pill-light text-slate-700 hover:text-slate-950'
                : 'vol-pill-dark text-slate-200 hover:text-white'
            }`}
          >
            Explorar
          </button>
        </div>
      </div>
    </div>
  )
}
