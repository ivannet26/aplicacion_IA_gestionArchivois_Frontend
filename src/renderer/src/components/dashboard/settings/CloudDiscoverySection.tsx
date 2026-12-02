import { Check, Plus } from 'lucide-react'
import { MODEL_CAPABILITIES } from '@renderer/services/aiSettingsDefaults'
import type {
  CloudAiProvider,
  CloudModelCatalogItem,
  DiscoveredCloudModelItem,
  DiscoverSessionEntry,
  ModelCapability
} from '@renderer/types/aiSettings.types'
import type { SettingsToneClasses } from './settingsThemeClasses'

interface CloudDiscoverySectionProps {
  inspectedProvider: CloudAiProvider
  activeProviderLabel: string
  activeCapability: ModelCapability
  activeCapabilityLabel: string
  cloudCatalog: CloudModelCatalogItem[]
  inspectedDiscovery?: DiscoverSessionEntry
  discoveredForCapability: DiscoveredCloudModelItem[]
  showManualInput: boolean
  manualModelId: string
  onSelectCapability: (capability: ModelCapability) => void
  onToggleManualInput: () => void
  onChangeManualModelId: (value: string) => void
  onAddManualModel: () => void
  onToggleDiscoveredModel: (model: DiscoveredCloudModelItem) => void
  tones: SettingsToneClasses
}

export default function CloudDiscoverySection({
  inspectedProvider,
  activeProviderLabel,
  activeCapability,
  activeCapabilityLabel,
  cloudCatalog,
  inspectedDiscovery,
  discoveredForCapability,
  showManualInput,
  manualModelId,
  onSelectCapability,
  onToggleManualInput,
  onChangeManualModelId,
  onAddManualModel,
  onToggleDiscoveredModel,
  tones
}: CloudDiscoverySectionProps): React.JSX.Element {
  const capabilityIndex = Math.max(
    0,
    MODEL_CAPABILITIES.findIndex((c) => c.id === activeCapability)
  )

  return (
    <div className="flex flex-col gap-4 px-6 py-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className={`text-xs font-semibold sm:text-sm ${tones.primaryText}`}>
          2. Modelos disponibles · {activeProviderLabel}
        </h3>

        <button
          type="button"
          onClick={onToggleManualInput}
          className={`tactile-btn inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium ${tones.quietBtn}`}
        >
          <Plus size={13} />
          <span>{showManualInput ? 'Cerrar manual' : 'Agregar ID manual'}</span>
        </button>
      </div>

      <div className={`relative grid grid-cols-4 rounded-full p-1 ${tones.trackBg}`}>
        <span
          aria-hidden="true"
          className={`vol-segment-thumb ${tones.thumbSurface}`}
          style={{
            width: 'calc((100% - 8px) / 4)',
            transform: `translate3d(${capabilityIndex * 100}%, 0, 0)`
          }}
        />
        {MODEL_CAPABILITIES.map((cap) => {
          const active = activeCapability === cap.id
          const enabledCount = cloudCatalog.filter(
            (m) => (m.capability ?? 'llm') === cap.id
          ).length

          return (
            <button
              key={cap.id}
              type="button"
              onClick={() => onSelectCapability(cap.id)}
              className={`gap-1.5 whitespace-nowrap px-2 py-1.5 text-xs sm:px-3 ${tones.segmentBtnClass(active)}`}
            >
              <span className="truncate">{cap.label}</span>
              <span
                className={`font-mono tabular-data rounded-full px-1.5 py-0.5 text-[10px] ${
                  active
                    ? tones.isLight
                      ? 'bg-slate-200/70 text-slate-800'
                      : 'bg-black/20 text-slate-200'
                    : 'text-slate-500'
                }`}
              >
                {enabledCount}
              </span>
            </button>
          )
        })}
      </div>

      {showManualInput && (
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={manualModelId}
            onChange={(e) => onChangeManualModelId(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                onAddManualModel()
              }
            }}
            placeholder={`ID manual para ${activeProviderLabel} (${activeCapabilityLabel})`}
            className={`font-mono min-w-[220px] flex-1 rounded-full px-4 py-1.5 text-xs focus:outline-none sm:text-sm ${tones.inputSurface}`}
          />
          <button
            type="button"
            onClick={onAddManualModel}
            className={`tactile-btn cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold ${tones.accentBtn}`}
          >
            Agregar
          </button>
        </div>
      )}

      {!inspectedDiscovery ? (
        <p className={`py-2 text-xs leading-relaxed sm:text-[13px] ${tones.subLabel}`}>
          Pulsa <strong className={tones.primaryText}>Conectar y explorar</strong> para consultar los
          modelos que {activeProviderLabel} tiene disponibles para tu API Key, o agrega un ID
          manualmente.
        </p>
      ) : discoveredForCapability.length === 0 ? (
        <p className={`py-2 text-xs leading-relaxed sm:text-[13px] ${tones.subLabel}`}>
          {activeProviderLabel} no reportó modelos en {activeCapabilityLabel}. Puedes cambiar de
          categoría o usar <strong className={tones.primaryText}>+ Agregar ID manual</strong>.
        </p>
      ) : (
        <div
          className={`-mx-6 divide-y border-t ${tones.dividerColor} ${
            tones.isLight ? 'border-slate-200/80' : 'border-white/[0.06]'
          }`}
        >
          {discoveredForCapability.map((model) => {
            const alreadyInCatalog = cloudCatalog.some(
              (m) => m.provider === inspectedProvider && m.modelId === model.modelId
            )
            return (
              <div
                key={`${inspectedProvider}-${model.modelId}`}
                className={`flex items-center justify-between gap-4 px-6 py-3 transition-colors ${
                  alreadyInCatalog
                    ? tones.isLight
                      ? 'bg-emerald-50/50'
                      : 'bg-emerald-500/[0.04]'
                    : tones.isLight
                      ? 'hover:bg-slate-50/70'
                      : 'hover:bg-white/[0.02]'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`text-xs font-semibold sm:text-sm ${tones.primaryText}`}>
                      {model.displayName}
                    </span>
                    <span className={`font-mono text-[11px] ${tones.subLabel}`}>
                      {model.modelId}
                    </span>
                  </div>
                  <p className={`tabular-data mt-0.5 text-[11px] ${tones.subLabel}`}>
                    {model.contextWindowLabel}
                    {model.supportsVision ? ' · Visión' : ''}
                    {model.supportsTools ? ' · Tools' : ''}
                    {model.isDeprecated ? ' · Deprecado' : ''}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onToggleDiscoveredModel(model)}
                  className={`tactile-btn inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium ${
                    alreadyInCatalog ? tones.softAccentBtn : tones.quietBtn
                  }`}
                >
                  {alreadyInCatalog ? (
                    <>
                      <Check size={12} strokeWidth={2.5} />
                      <span>Habilitado</span>
                    </>
                  ) : (
                    <>
                      <Plus size={12} />
                      <span>Habilitar</span>
                    </>
                  )}
                </button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
