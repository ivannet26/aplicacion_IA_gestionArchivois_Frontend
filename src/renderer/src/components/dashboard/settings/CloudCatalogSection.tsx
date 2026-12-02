import { Check, Trash2 } from 'lucide-react'
import { MODEL_CAPABILITIES } from '@renderer/services/aiSettingsDefaults'
import type { CloudModelCatalogItem, ModelCapability } from '@renderer/types/aiSettings.types'
import type { SettingsToneClasses } from './settingsThemeClasses'

interface CloudCatalogSectionProps {
  effectiveAdminView: boolean
  activeCapability: ModelCapability
  activeCapabilityLabel: string
  catalogForCapability: CloudModelCatalogItem[]
  apiEndpoint: string
  testingProxy: boolean
  isModelActiveInCapability: (item: CloudModelCatalogItem) => boolean
  onSelectCapability: (capability: ModelCapability) => void
  onToggleAvailability: (id: string) => void
  onActivateModel: (item: CloudModelCatalogItem) => void
  onRemoveModel: (id: string) => void
  onChangeEndpoint: (value: string) => void
  onTestProxy: () => void
  tones: SettingsToneClasses
}

export default function CloudCatalogSection({
  effectiveAdminView,
  activeCapability,
  activeCapabilityLabel,
  catalogForCapability,
  apiEndpoint,
  testingProxy,
  isModelActiveInCapability,
  onSelectCapability,
  onToggleAvailability,
  onActivateModel,
  onRemoveModel,
  onChangeEndpoint,
  onTestProxy,
  tones
}: CloudCatalogSectionProps): React.JSX.Element {
  const capabilityIndex = Math.max(
    0,
    MODEL_CAPABILITIES.findIndex((c) => c.id === activeCapability)
  )

  if (!effectiveAdminView) {
    return (
      <>
        <div className="px-6 py-4">
          <div className={`relative grid grid-cols-4 rounded-full p-1 ${tones.trackBg}`}>
            <span
              aria-hidden="true"
              className={`vol-segment-thumb ${tones.thumbSurface}`}
              style={{
                width: 'calc((100% - 8px) / 4)',
                transform: `translate3d(${capabilityIndex * 100}%, 0, 0)`
              }}
            />
            {MODEL_CAPABILITIES.map((cap) => (
              <button
                key={cap.id}
                type="button"
                onClick={() => onSelectCapability(cap.id)}
                className={`whitespace-nowrap px-2 py-1.5 text-xs sm:px-3 ${tones.segmentBtnClass(activeCapability === cap.id)}`}
              >
                <span className="truncate">{cap.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className={`divide-y ${tones.dividerColor}`}>
          {catalogForCapability.length === 0 ? (
            <p className={`px-6 py-4 text-xs sm:text-[13px] ${tones.subLabel}`}>
              No hay modelos públicos configurados para {activeCapabilityLabel}.
            </p>
          ) : (
            catalogForCapability.map((item) => {
              const isActive = isModelActiveInCapability(item)
              return (
                <div
                  key={item.id}
                  className={`flex items-center justify-between gap-4 px-6 py-4 transition-colors ${
                    isActive
                      ? tones.isLight
                        ? 'bg-emerald-50/70'
                        : 'bg-emerald-500/[0.06]'
                      : tones.isLight
                        ? 'hover:bg-slate-50/80'
                        : 'hover:bg-white/[0.02]'
                  }`}
                >
                  <div className="flex flex-1 flex-col text-left">
                    <span className={`text-sm font-semibold sm:text-[15px] ${tones.primaryText}`}>
                      {item.displayName}
                    </span>
                    <span className={`tabular-data mt-0.5 text-xs sm:text-[13px] ${tones.subLabel}`}>
                      {item.provider} · {item.contextWindowLabel}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onActivateModel(item)}
                    className={`tactile-btn inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                      isActive ? tones.accentBtn : tones.quietBtn
                    }`}
                  >
                    {isActive && <Check size={13} strokeWidth={2.5} />}
                    <span>{isActive ? 'Activo' : 'Seleccionar'}</span>
                  </button>
                </div>
              )
            })
          )}
        </div>

        <div className="flex items-center justify-between gap-4 px-6 py-4">
          <span className={`text-xs sm:text-[13px] ${tones.subLabel}`}>
            Conexión gestionada por el proxy corporativo
          </span>
          <button
            type="button"
            onClick={onTestProxy}
            disabled={testingProxy}
            className={`tactile-btn cursor-pointer rounded-full px-4 py-1.5 text-xs font-medium disabled:opacity-60 sm:text-sm ${tones.quietBtn}`}
          >
            {testingProxy ? 'Verificando...' : 'Verificar conexión'}
          </button>
        </div>
      </>
    )
  }

  return (
    <div className={`flex flex-col divide-y ${tones.dividerColor}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 px-6 py-4">
        <div>
          <h3 className={`text-xs font-semibold sm:text-sm ${tones.primaryText}`}>
            3. Catálogo habilitado GM · {activeCapabilityLabel}
          </h3>
          <p className={`mt-0.5 text-xs ${tones.subLabel}`}>
            Elige cuál queda activo por defecto y qué ven los colaboradores
          </p>
        </div>
        <span className={`font-mono tabular-data text-xs ${tones.subLabel}`}>
          {catalogForCapability.length} en {activeCapability.toUpperCase()}
        </span>
      </div>

      {catalogForCapability.length === 0 ? (
        <p className={`px-6 py-4 text-xs sm:text-[13px] ${tones.subLabel}`}>
          No hay modelos habilitados para {activeCapabilityLabel}. Habilita uno desde el explorador
          superior o agrega su ID manualmente.
        </p>
      ) : (
        catalogForCapability.map((item) => {
          const isActive = isModelActiveInCapability(item)
          return (
            <div
              key={item.id}
              className={`flex flex-wrap items-center justify-between gap-3 px-6 py-3.5 transition-colors ${
                isActive
                  ? tones.isLight
                    ? 'bg-emerald-50/75'
                    : 'bg-emerald-500/[0.06]'
                  : tones.isLight
                    ? 'hover:bg-slate-50/70'
                    : 'hover:bg-white/[0.02]'
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`text-sm font-semibold ${tones.primaryText}`}>
                    {item.displayName}
                  </span>
                  <span className={`font-mono text-[11px] ${tones.subLabel}`}>{item.modelId}</span>
                </div>
                <span className={`tabular-data mt-0.5 block text-xs ${tones.subLabel}`}>
                  {item.provider} · {item.contextWindowLabel}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onToggleAvailability(item.id)}
                  className={`tactile-btn cursor-pointer rounded-full px-3 py-1 text-[11px] font-medium ${
                    item.enabledForUsers ? tones.softAccentBtn : tones.quietBtn
                  }`}
                >
                  {item.enabledForUsers ? 'Visible' : 'Oculto'}
                </button>

                <button
                  type="button"
                  onClick={() => onActivateModel(item)}
                  className={`tactile-btn inline-flex cursor-pointer items-center gap-1 rounded-full px-3.5 py-1 text-xs font-semibold ${
                    isActive ? tones.accentBtn : tones.quietBtn
                  }`}
                >
                  {isActive && <Check size={12} strokeWidth={2.5} />}
                  <span>{isActive ? 'Activo' : 'Activar'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onRemoveModel(item.id)}
                  aria-label={`Quitar ${item.displayName} del catálogo`}
                  className={`tactile-btn flex h-7 w-7 cursor-pointer items-center justify-center rounded-full ${tones.quietBtn}`}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          )
        })
      )}

      <div className="flex flex-wrap items-center gap-3 px-6 py-4">
        <div className="min-w-[220px] flex-1">
          <label className={`mb-1.5 block text-xs font-medium ${tones.subLabel}`}>
            Proxy Endpoint FastAPI
          </label>
          <input
            type="text"
            value={apiEndpoint}
            onChange={(e) => onChangeEndpoint(e.target.value)}
            className={`font-mono w-full rounded-full px-4 py-1.5 text-xs focus:outline-none sm:text-sm ${tones.inputSurface}`}
          />
        </div>
        <button
          type="button"
          onClick={onTestProxy}
          disabled={testingProxy}
          className={`tactile-btn mt-5 cursor-pointer rounded-full px-4 py-1.5 text-xs font-medium disabled:opacity-60 sm:text-sm ${tones.quietBtn}`}
        >
          {testingProxy ? 'Probando...' : 'Probar proxy'}
        </button>
      </div>
    </div>
  )
}
