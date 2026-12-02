import type { AIModelSettings, ThemeMode } from '@renderer/types/dashboard.types'

interface SupportSettingsPanelProps {
  theme: ThemeMode
  settings: AIModelSettings
  onNotify: (message: string) => void
}

const HARDWARE_TIPS = [
  {
    vram: '2 GB VRAM',
    model: 'Qwen 3.5 2B',
    note: 'Comandos cortos y transcripción CPU'
  },
  {
    vram: '4 GB VRAM',
    model: 'Qwen 3.5 4B',
    note: 'Uso diario y herramientas Drive'
  },
  {
    vram: '8 GB+ VRAM',
    model: 'Qwen 3.5 9B',
    note: 'Metrados extensos y código AutoLISP'
  }
] as const

export default function SupportSettingsPanel({
  theme,
  settings,
  onNotify
}: SupportSettingsPanelProps): React.JSX.Element {
  const isLight = theme === 'light'
  const dividerColor = isLight ? 'divide-slate-200' : 'divide-white/[0.07]'
  const primaryText = isLight ? 'text-slate-900' : 'text-slate-100'
  const subLabel = isLight ? 'text-slate-500' : 'text-slate-400'

  function handleCopyDiagnostics(): void {
    const info = [
      'GM Workspace Desktop v1.0.0',
      `Modo activo: ${settings.mode === 'api' ? `Cloud (${settings.apiModel})` : `Local (${settings.localModelName})`}`,
      `Pipeline Voz: ${settings.voicePipelineMode}`,
      `KV Cache Q8: ${settings.quantizeKvCache ? 'Sí' : 'No'}`
    ].join(' | ')

    void navigator.clipboard?.writeText(info)
    onNotify('Diagnóstico copiado al portapapeles.')
  }

  return (
    <div className={`flex flex-col divide-y ${dividerColor}`}>
      {/* 1. Guía rápida de VRAM */}
      <div className="px-6 py-5">
        <h2 className={`mb-3 text-sm font-semibold sm:text-[15px] ${primaryText}`}>
          Guía rápida de VRAM
        </h2>

        <div className={`divide-y ${dividerColor}`}>
          {HARDWARE_TIPS.map((item) => (
            <div
              key={item.model}
              className="grid grid-cols-1 gap-1.5 py-3 sm:grid-cols-12 sm:items-center sm:gap-4"
            >
              <span
                className={`font-mono tabular-data text-xs font-medium sm:col-span-3 sm:text-[13px] ${
                  isLight ? 'text-emerald-700' : 'text-emerald-400'
                }`}
              >
                {item.vram}
              </span>
              <span className={`text-xs font-medium sm:col-span-3 sm:text-sm ${primaryText}`}>
                {item.model}
              </span>
              <span className={`text-xs sm:col-span-6 sm:text-right sm:text-[13px] ${subLabel}`}>
                {item.note}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* 2. Contacto TI */}
      <div className="flex items-center justify-between gap-4 px-6 py-5">
        <span className={`text-sm font-semibold sm:text-[15px] ${primaryText}`}>
          Soporte técnico
        </span>
        <span className={`font-mono text-xs sm:text-[13px] ${subLabel}`}>
          soporte@gmingenieros.com
        </span>
      </div>

      {/* 3. Diagnóstico */}
      <div className="flex items-center justify-between gap-4 px-6 py-5">
        <span className={`font-mono text-xs font-medium sm:text-sm ${primaryText}`}>
          GM Workspace v1.0.0
        </span>
        <button
          type="button"
          onClick={handleCopyDiagnostics}
          className={`tactile-btn cursor-pointer rounded-full px-4 py-1.5 text-xs font-medium sm:text-sm ${
            isLight
              ? 'vol-pill-light text-slate-700 hover:text-slate-950'
              : 'vol-pill-dark text-slate-200 hover:text-white'
          }`}
        >
          Copiar diagnóstico
        </button>
      </div>
    </div>
  )
}
