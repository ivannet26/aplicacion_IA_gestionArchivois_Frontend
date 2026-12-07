import { useCallback, useState } from 'react'
import { ArrowLeft, ChevronRight, Cpu, LifeBuoy, Palette, Sliders } from 'lucide-react'
import { useSettingsSync } from '@renderer/hooks/useSettingsSync'
import ModelSettingsPanel from './settings/ModelSettingsPanel'
import AppearanceSettingsPanel from './settings/AppearanceSettingsPanel'
import GeneralAccountPanel from './settings/GeneralAccountPanel'
import SupportSettingsPanel from './settings/SupportSettingsPanel'
import type { AIModelSettings, SettingsCategoryId } from '@renderer/types/aiSettings.types'
import type {
  AppearanceSettings,
  GeneralClientSettings,
  ThemeMode
} from '@renderer/types/dashboard.types'

interface SettingsViewProps {
  theme: ThemeMode
  appearance: AppearanceSettings
  onUpdateAppearance: (next: AppearanceSettings) => void
  generalSettings: GeneralClientSettings
  onUpdateGeneralSettings: (next: GeneralClientSettings) => void
  settings: AIModelSettings
  onUpdateSettings: (next: AIModelSettings) => void
  canManageModels?: boolean
  onNavigateProfile?: () => void
}

const SETTINGS_CATEGORIES: {
  id: SettingsCategoryId
  label: string
  description: string
  icon: React.ComponentType<{ size?: number; className?: string }>
}[] = [
  {
    id: 'general',
    label: 'General',
    description: 'Arranque, seguridad y cuenta activa',
    icon: Sliders
  },
  {
    id: 'modelos',
    label: 'Modelos y Voz',
    description: 'Enrutamiento Cloud, Qwen 3.5 local y voz',
    icon: Cpu
  },
  {
    id: 'apariencia',
    label: 'Apariencia',
    description: 'Tema, color de acento y tipografía',
    icon: Palette
  },
  {
    id: 'soporte',
    label: 'Soporte',
    description: 'Guía de VRAM y diagnóstico',
    icon: LifeBuoy
  }
]

const ACCENT_LABELS: Record<AppearanceSettings['accentColor'], string> = {
  emerald: 'Esmeralda',
  violet: 'Morado',
  sky: 'Cian'
}

export default function SettingsView({
  theme,
  appearance,
  onUpdateAppearance,
  generalSettings,
  onUpdateGeneralSettings,
  settings,
  onUpdateSettings,
  canManageModels = false,
  onNavigateProfile
}: SettingsViewProps): React.JSX.Element {
  const [activeCategory, setActiveCategory] = useState<SettingsCategoryId | null>(null)
  const [formState, setFormState] = useState<AIModelSettings>(settings)
  const [syncedSettings, setSyncedSettings] = useState<AIModelSettings>(settings)
  const [previewAsUser, setPreviewAsUser] = useState(false)

  if (settings !== syncedSettings) {
    setSyncedSettings(settings)
    setFormState(settings)
  }

  const isLight = theme === 'light'
  const effectiveAdminView = canManageModels && !previewAsUser
  const currentMeta = SETTINGS_CATEGORIES.find((c) => c.id === activeCategory) ?? null

  const { savedNotice, saving, showNotice, handleSave } = useSettingsSync({
    activeCategory,
    canManageModels,
    formState,
    onUpdateSettings
  })

  const surfaceFrame = isLight
    ? 'border-slate-200 bg-white/85 backdrop-blur-xl shadow-xs'
    : 'border-[var(--border-tonal)] bg-[var(--surface-l1)] backdrop-blur-xl shadow-[0_8px_30px_rgba(0,0,0,0.28)]'

  const dividerColor = isLight ? 'divide-slate-200' : 'divide-white/[0.05]'

  const handleModelFormChange = useCallback<React.Dispatch<React.SetStateAction<AIModelSettings>>>(
    (updater) => {
      setFormState((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater
        // Persiste al instante si un modelo local terminó de descargarse o cambió de estado ready <-> running.
        const installOrRunChanged = next.localCatalog.some((item, idx) => {
          const prevItem = prev.localCatalog[idx]
          return (
            prevItem &&
            item.installStatus !== prevItem.installStatus &&
            (item.installStatus === 'ready' || item.installStatus === 'running')
          )
        })
        if (installOrRunChanged) {
          queueMicrotask(() => onUpdateSettings(next))
        }
        return next
      })
    },
    [onUpdateSettings]
  )

  function getCategoryValue(id: SettingsCategoryId): string {
    if (id === 'general') {
      return generalSettings.confirmBeforeToolExec ? 'Confirmación activa' : 'Directo'
    }
    if (id === 'modelos') {
      return formState.mode === 'api' ? formState.apiModel : formState.localModelName
    }
    if (id === 'apariencia') {
      return `${isLight ? 'Claro' : 'Oscuro'} · ${ACCENT_LABELS[appearance.accentColor]}`
    }
    return 'v1.0.0'
  }

  return (
    <form
      onSubmit={handleSave}
      className="surface-enter mx-auto flex w-full max-w-5xl flex-col gap-6 pb-10"
    >
      {/* Cabecera */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {currentMeta ? (
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setActiveCategory(null)}
              className={`tactile-btn flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium sm:text-sm ${
                isLight
                  ? 'vol-pill-light text-slate-700 hover:text-slate-950'
                  : 'vol-pill-dark text-slate-200 hover:text-white'
              }`}
            >
              <ArrowLeft size={15} />
              <span>Configuración</span>
            </button>
            <span className={isLight ? 'text-slate-300' : 'text-slate-600'}>/</span>
            <h1
              className={`font-display text-xl font-semibold tracking-[-0.025em] sm:text-2xl ${
                isLight ? 'text-slate-900' : 'text-white'
              }`}
            >
              {currentMeta.label}
            </h1>
          </div>
        ) : (
          <h1
            className={`font-display text-2xl font-semibold tracking-[-0.025em] sm:text-3xl ${
              isLight ? 'text-slate-900' : 'text-white'
            }`}
          >
            Configuración
          </h1>
        )}

        {activeCategory && (
          <div className="flex items-center gap-2.5">
            {canManageModels && activeCategory === 'modelos' && (
              <button
                type="button"
                onClick={() => setPreviewAsUser((prev) => !prev)}
                className={`tactile-btn cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium sm:text-sm ${
                  previewAsUser
                    ? isLight
                      ? 'border border-amber-300 bg-gradient-to-b from-amber-50 to-amber-100 text-amber-900 shadow-[inset_0_1px_0_#ffffff,0_2px_4px_rgba(0,0,0,0.08)]'
                      : 'border border-amber-400/35 bg-gradient-to-b from-amber-400/20 to-amber-500/10 text-amber-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),inset_0_-1px_0_rgba(0,0,0,0.3),0_2px_5px_rgba(0,0,0,0.35)]'
                    : isLight
                      ? 'vol-pill-light text-slate-700 hover:text-slate-950'
                      : 'vol-pill-dark text-slate-200 hover:text-white'
                }`}
              >
                {previewAsUser ? 'Vista usuario: Activa' : 'Vista usuario'}
              </button>
            )}

            <button
              type="submit"
              disabled={saving}
              className={`tactile-btn cursor-pointer rounded-full px-4.5 py-1.5 text-xs font-semibold disabled:opacity-60 sm:text-sm ${
                isLight ? 'vol-accent-light' : 'vol-accent-dark'
              }`}
            >
              {saving ? 'Guardando...' : 'Guardar'}
            </button>
          </div>
        )}
      </div>

      {savedNotice && (
        <div
          className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium sm:text-sm ${
            isLight
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300'
          }`}
        >
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          <span>{savedNotice}</span>
        </div>
      )}

      {activeCategory === null ? (
        <div className={`divide-y overflow-hidden rounded-2xl border ${surfaceFrame} ${dividerColor}`}>
          {SETTINGS_CATEGORIES.map((category) => {
            const Icon = category.icon
            const summary = getCategoryValue(category.id)

            return (
              <button
                key={category.id}
                type="button"
                onClick={() => setActiveCategory(category.id)}
                className={`group flex w-full cursor-pointer items-center justify-between gap-5 px-6 py-5 text-left transition-colors duration-150 ease-[var(--ease-out)] ${
                  isLight ? 'hover:bg-slate-50/90' : 'hover:bg-white/[0.03]'
                }`}
              >
                <div className="flex items-center gap-4">
                  <Icon
                    size={18}
                    className={`shrink-0 transition-colors ${
                      isLight
                        ? 'text-slate-500 group-hover:text-emerald-700'
                        : 'text-slate-400 group-hover:text-emerald-400'
                    }`}
                  />
                  <div>
                    <h2
                      className={`text-base font-semibold ${
                        isLight ? 'text-slate-900' : 'text-slate-100'
                      }`}
                    >
                      {category.label}
                    </h2>
                    <p
                      className={`mt-0.5 text-xs sm:text-sm ${
                        isLight ? 'text-slate-500' : 'text-slate-400'
                      }`}
                    >
                      {category.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span
                    className={`font-mono hidden text-xs sm:inline ${
                      isLight ? 'text-slate-500' : 'text-slate-400'
                    }`}
                  >
                    {summary}
                  </span>
                  <ChevronRight
                    size={17}
                    className={`shrink-0 transition-transform duration-150 ease-[var(--ease-out)] group-hover:translate-x-0.5 ${
                      isLight
                        ? 'text-slate-400 group-hover:text-slate-700'
                        : 'text-slate-500 group-hover:text-slate-300'
                    }`}
                  />
                </div>
              </button>
            )
          })}
        </div>
      ) : (
        <div className={`surface-enter overflow-visible rounded-2xl border ${surfaceFrame}`}>
          {activeCategory === 'general' && (
            <GeneralAccountPanel
              theme={theme}
              generalSettings={generalSettings}
              onUpdateGeneralSettings={onUpdateGeneralSettings}
              onNavigateProfile={onNavigateProfile}
              onNotify={showNotice}
            />
          )}

          {activeCategory === 'modelos' && (
            <ModelSettingsPanel
              theme={theme}
              formState={formState}
              setFormState={handleModelFormChange}
              modelsStoragePath={generalSettings.modelsStoragePath}
              effectiveAdminView={effectiveAdminView}
              onNotify={showNotice}
            />
          )}

          {activeCategory === 'apariencia' && (
            <AppearanceSettingsPanel
              appearance={appearance}
              onUpdateAppearance={onUpdateAppearance}
              onNotify={showNotice}
            />
          )}

          {activeCategory === 'soporte' && (
            <SupportSettingsPanel theme={theme} settings={formState} onNotify={showNotice} />
          )}
        </div>
      )}
    </form>
  )
}
