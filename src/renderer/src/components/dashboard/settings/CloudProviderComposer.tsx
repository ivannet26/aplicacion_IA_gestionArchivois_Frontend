import { Eye, EyeOff, KeyRound, Loader2, Sparkles } from 'lucide-react'
import { CLOUD_PROVIDERS } from '@renderer/services/aiSettingsDefaults'
import type { CloudAiProvider, ProviderBadgeMeta } from '@renderer/types/aiSettings.types'
import type { SettingsToneClasses } from './settingsThemeClasses'

interface CloudProviderComposerProps {
  inspectedProvider: CloudAiProvider
  activeProviderLabel: string
  currentProviderKey: string
  showApiKey: boolean
  discovering: boolean
  hasNewDraftKey: boolean
  hasSavedMask: boolean
  inspectedStatusMeta: ProviderBadgeMeta
  getProviderStatusMeta: (provider: CloudAiProvider) => ProviderBadgeMeta
  onSelectProvider: (provider: CloudAiProvider) => void
  onChangeKey: (value: string) => void
  onToggleShowApiKey: () => void
  onDiscoverModels: () => void
  tones: SettingsToneClasses
}

export default function CloudProviderComposer({
  inspectedProvider,
  activeProviderLabel,
  currentProviderKey,
  showApiKey,
  discovering,
  hasNewDraftKey,
  hasSavedMask,
  inspectedStatusMeta,
  getProviderStatusMeta,
  onSelectProvider,
  onChangeKey,
  onToggleShowApiKey,
  onDiscoverModels,
  tones
}: CloudProviderComposerProps): React.JSX.Element {
  const providerIndex = Math.max(
    0,
    CLOUD_PROVIDERS.findIndex((p) => p.id === inspectedProvider)
  )

  return (
    <div className="flex flex-col gap-4 px-6 py-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className={`text-xs font-semibold sm:text-sm ${tones.primaryText}`}>
            1. Proveedor y credencial
          </h3>
          <p className={`mt-0.5 text-xs ${tones.subLabel}`}>
            Elige un proveedor para explorar sus modelos disponibles
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium ${inspectedStatusMeta.badgeClass}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${inspectedStatusMeta.dotClass}`} />
          <span>{inspectedStatusMeta.label}</span>
        </span>
      </div>

      <div className={`relative grid grid-cols-3 rounded-full p-1 ${tones.trackBg}`}>
        <span
          aria-hidden="true"
          className={`vol-segment-thumb ${tones.thumbSurface}`}
          style={{
            width: 'calc((100% - 8px) / 3)',
            transform: `translate3d(${providerIndex * 100}%, 0, 0)`
          }}
        />
        {CLOUD_PROVIDERS.map((provider) => {
          const selected = inspectedProvider === provider.id
          const status = getProviderStatusMeta(provider.id)
          return (
            <button
              key={provider.id}
              type="button"
              onClick={() => onSelectProvider(provider.id)}
              className={`gap-2 px-3 py-1.5 text-xs sm:text-sm ${tones.segmentBtnClass(selected)}`}
            >
              <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${status.dotClass}`} />
              <span>{provider.label}</span>
            </button>
          )
        })}
      </div>

      <div
        className={`flex flex-col gap-3 rounded-[22px] px-4 py-3 transition-[border-color,box-shadow] duration-150 ease-[var(--ease-out)] ${tones.wellSurface}`}
      >
        <div className="flex items-center gap-2.5">
          <KeyRound size={15} className={`shrink-0 ${tones.subLabel}`} />
          <input
            type={showApiKey ? 'text' : 'password'}
            value={currentProviderKey}
            onChange={(e) => onChangeKey(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                onDiscoverModels()
              }
            }}
            placeholder={`Pega tu API Key de ${activeProviderLabel} o usa la guardada`}
            aria-label={`API Key de ${activeProviderLabel}`}
            className={`font-mono w-full bg-transparent text-xs focus:outline-none sm:text-sm ${
              tones.isLight
                ? 'text-slate-900 placeholder:text-slate-400'
                : 'text-slate-100 placeholder:text-slate-500'
            }`}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <span className={`text-[11px] ${tones.subLabel}`}>
            {hasNewDraftKey
              ? `Nueva clave de ${activeProviderLabel} · sin guardar aún`
              : hasSavedMask
                ? `Clave cifrada guardada (${activeProviderLabel})`
                : `Sin clave configurada para ${activeProviderLabel}`}
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleShowApiKey}
              aria-label={showApiKey ? 'Ocultar API Key' : 'Mostrar API Key'}
              className={`tactile-btn flex h-8 w-8 cursor-pointer items-center justify-center rounded-full ${tones.quietBtn}`}
            >
              {showApiKey ? <EyeOff size={14} /> : <Eye size={14} />}
            </button>

            <button
              type="button"
              onClick={onDiscoverModels}
              disabled={discovering}
              className={`tactile-btn inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold disabled:opacity-60 ${tones.accentBtn}`}
            >
              {discovering ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Sparkles size={14} />
              )}
              <span>{discovering ? 'Explorando...' : 'Conectar y explorar'}</span>
            </button>
          </div>
        </div>
      </div>

      <p className={`text-[11px] ${tones.subLabel}`}>
        La API Key y los modelos habilitados se guardan en el servidor únicamente al pulsar Guardar.
      </p>
    </div>
  )
}
