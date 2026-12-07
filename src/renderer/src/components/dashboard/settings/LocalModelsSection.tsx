import { Loader2 } from 'lucide-react'
import SettingsSwitch from './SettingsSwitch'
import type { LocalModelCatalogItem } from '@renderer/types/aiSettings.types'
import type { SettingsToneClasses } from './settingsThemeClasses'

interface LocalModelsSectionProps {
  localCatalog: LocalModelCatalogItem[]
  selectedLocalModelId: string
  localBaseUrl: string
  localContextWindow: number
  quantizeKvCache: boolean
  disableThinkingOnToolCalls: boolean
  effectiveAdminView: boolean
  startingModelId: string | null
  testingLocal: boolean
  localHealthLabel: string | null
  downloadStageByModel: Record<string, 'runtime' | 'model'>
  onInstallModel: (model: LocalModelCatalogItem) => void
  onCancelDownload: (modelId: string) => void
  onToggleStartModel: (model: LocalModelCatalogItem) => void
  onUpdateModelUrl: (modelId: string, downloadUrl: string) => void
  onChangeLocalBaseUrl: (value: string) => void
  onChangeLocalContextWindow: (tokens: number) => void
  onTestLocalConnection: () => void
  onToggleQuantizeKvCache: (next: boolean) => void
  onToggleDisableThinking: (next: boolean) => void
  tones: SettingsToneClasses
}

export default function LocalModelsSection({
  localCatalog,
  selectedLocalModelId,
  localBaseUrl,
  localContextWindow,
  quantizeKvCache,
  disableThinkingOnToolCalls,
  effectiveAdminView,
  startingModelId,
  testingLocal,
  localHealthLabel,
  downloadStageByModel,
  onInstallModel,
  onCancelDownload,
  onToggleStartModel,
  onUpdateModelUrl,
  onChangeLocalBaseUrl,
  onChangeLocalContextWindow,
  onTestLocalConnection,
  onToggleQuantizeKvCache,
  onToggleDisableThinking,
  tones,
}: LocalModelsSectionProps): React.JSX.Element {


  // logica :v


  return (
    <div className={`flex flex-col divide-y ${tones.dividerColor}`}>
      {localCatalog.map((model) => {
        const isSelected = selectedLocalModelId === model.id
        const isRunning = model.installStatus === 'running'
        const isReady = model.installStatus === 'ready'
        const isDownloading = model.installStatus === 'downloading'
        const isStarting = startingModelId === model.id
        const downloadLabel =
          downloadStageByModel[model.id] === 'runtime' ? 'Instalando motor' : 'Descargando'

        return (
          <div
            key={model.id}
            className={`flex flex-col gap-3 px-6 py-5 transition-colors ${
              isSelected
                ? tones.isLight
                  ? 'bg-emerald-50/50'
                  : 'bg-emerald-500/[0.04]'
                : ''
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2.5">
                  <span className={`text-sm font-semibold sm:text-[15px] ${tones.primaryText}`}>
                    {model.name}
                  </span>
                  {model.recommended && (
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                        tones.isLight
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-emerald-500/15 text-emerald-300'
                      }`}
                    >
                      Recomendado
                    </span>
                  )}
                </div>
                <p className={`font-mono tabular-data mt-0.5 text-xs sm:text-[13px] ${tones.subLabel}`}>
                  {model.recommendedGpu} · {model.diskSizeGb.toFixed(1)} GB ·{' '}
                  {model.vramRequiredLabel}
                </p>
              </div>

              <div className="shrink-0">
                {isDownloading ? (
                  <div className="flex w-40 flex-col gap-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className={tones.subLabel}>{downloadLabel}</span>
                      <span className={`font-mono tabular-data font-medium ${tones.primaryText}`}>
                        {model.downloadProgress}%
                      </span>
                    </div>
                    <div
                      className={`h-2 w-full overflow-hidden rounded-full ${
                        tones.isLight ? 'bg-slate-200' : 'bg-white/10'
                      }`}
                    >
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                        style={{ width: `${model.downloadProgress}%` }}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => onCancelDownload(model.id)}
                      className={`self-end text-[11px] font-medium transition-colors ${
                        tones.isLight
                          ? 'text-slate-500 hover:text-rose-600'
                          : 'text-slate-400 hover:text-rose-400'
                      }`}
                    >
                      Cancelar
                    </button>
                  </div>
                ) : isReady || isRunning ? (
                  <button
                    type="button"
                    disabled={isStarting || (startingModelId !== null && !isRunning)}
                    onClick={() => onToggleStartModel(model)}
                    className={`tactile-btn inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium disabled:opacity-60 sm:text-sm ${
                      isRunning ? tones.accentBtn : tones.quietBtn
                    }`}
                  >
                    {isStarting && <Loader2 size={13} className="animate-spin" />}
                    <span>{isRunning ? 'Detener' : isStarting ? 'Iniciando...' : 'Iniciar'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onInstallModel(model)}
                    className={`tactile-btn cursor-pointer rounded-full px-4 py-1.5 text-xs font-medium sm:text-sm ${tones.quietBtn}`}
                  >
                    Descargar
                  </button>
                )}
              </div>
            </div>

            {effectiveAdminView && (
              <input
                type="url"
                value={model.downloadUrl}
                aria-label={`Origen GGUF de ${model.name}`}
                onChange={(e) => onUpdateModelUrl(model.id, e.target.value)}
                className={`font-mono w-full rounded-full px-4 py-1.5 text-xs focus:outline-none ${tones.inputSurface}`}
              />
            )}
          </div>
        )
      })}

      <div className="flex flex-wrap items-center gap-3 px-6 py-4">
        <div className="min-w-[220px] flex-1">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label className={`text-xs font-medium ${tones.subLabel}`}>
              Endpoint Runtime Local (llama-server)
            </label>
            {localHealthLabel && (
              <span className={`font-mono text-[11px] ${tones.subLabel}`}>{localHealthLabel}</span>
            )}
          </div>
          <input
            type="text"
            value={localBaseUrl}
            onChange={(e) => onChangeLocalBaseUrl(e.target.value)}
            className={`font-mono w-full rounded-full px-4 py-1.5 text-xs focus:outline-none sm:text-sm ${tones.inputSurface}`}
          />
        </div>
        <button
          type="button"
          onClick={onTestLocalConnection}
          disabled={testingLocal}
          className={`tactile-btn mt-5 cursor-pointer rounded-full px-4 py-1.5 text-xs font-medium disabled:opacity-60 sm:text-sm ${tones.quietBtn}`}
        >
          {testingLocal ? 'Verificando...' : 'Probar local'}
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4">
        <div>
          <p className={`text-sm font-medium sm:text-[15px] ${tones.primaryText}`}>
            Ventana de contexto (<span className="font-mono text-xs sm:text-sm">--ctx-size</span>)
          </p>
          <p className={`mt-0.5 text-xs sm:text-[13px] ${tones.subLabel}`}>
            Mayor contexto permite textos más largos pero usa más VRAM
          </p>
        </div>
        <select
          aria-label="Ventana de contexto local"
          value={localContextWindow}
          onChange={(e) => onChangeLocalContextWindow(Number(e.target.value))}
          className={`rounded-xl px-3.5 py-2 text-xs font-medium focus:outline-none sm:text-sm ${tones.inputSurface}`}
        >
          <option value={4096} className={tones.optionClass}>
            4 096 tokens · Ahorro VRAM
          </option>
          <option value={8192} className={tones.optionClass}>
            8 192 tokens · Recomendado
          </option>
          <option value={16384} className={tones.optionClass}>
            16 384 tokens · Documentos largos
          </option>
        </select>
      </div>

      <div className='flex items-center justify-between gap-4 px-6 py-4'>
        <h2>Ventana de contexto</h2>
        <h3>Mayor contexto permite textos mas largos</h3>
      </div>
      <div className="flex items-center justify-between gap-4 px-6 py-4">
        <div>
          <p className={`text-sm font-medium sm:text-[15px] ${tones.primaryText}`}>
            Cuantizar KV Cache (Q8_0)
          </p>
          <p className={`mt-0.5 text-xs sm:text-[13px] ${tones.subLabel}`}>
            Reduce ~30% el uso de VRAM
          </p>
        </div>
        <SettingsSwitch
          checked={quantizeKvCache}
          onChange={onToggleQuantizeKvCache}
          isLight={tones.isLight}
          label="Cuantizar KV Cache (Q8_0)"
        />
      </div>

      <div className="flex items-center justify-between gap-4 px-6 py-4">
        <div>
          <p className={`text-sm font-medium sm:text-[15px] ${tones.primaryText}`}>
            Respuesta directa en herramientas
          </p>
          <p className={`mt-0.5 text-xs sm:text-[13px] ${tones.subLabel}`}>
            Omite bloques &lt;think&gt; al ejecutar acciones
          </p>
        </div>
        <SettingsSwitch
          checked={disableThinkingOnToolCalls}
          onChange={onToggleDisableThinking}
          isLight={tones.isLight}
          label="Respuesta directa en herramientas"
        />
      </div>
    </div>
  )
}
