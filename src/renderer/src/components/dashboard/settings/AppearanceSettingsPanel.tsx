import SettingsSwitch from './SettingsSwitch'
import type {
  AccentPaletteId,
  AppearanceSettings,
  WorkspaceFontId
} from '@renderer/types/dashboard.types'

interface AppearanceSettingsPanelProps {
  appearance: AppearanceSettings
  onUpdateAppearance: (next: AppearanceSettings) => void
  onNotify: (message: string) => void
}

const ACCENT_PALETTES: { id: AccentPaletteId; name: string; dotClass: string }[] = [
  { id: 'emerald', name: 'Esmeralda', dotClass: 'bg-[#10b981]' },
  { id: 'violet', name: 'Morado', dotClass: 'bg-[#8b5cf6]' },
  { id: 'sky', name: 'Cian', dotClass: 'bg-[#0ea5e9]' }
]

const FONT_PRESETS: { id: WorkspaceFontId; name: string }[] = [
  { id: 'outfit-jakarta', name: 'Outfit' },
  { id: 'manrope', name: 'Manrope' },
  { id: 'system-compact', name: 'Sistema' }
]

export default function AppearanceSettingsPanel({
  appearance,
  onUpdateAppearance,
  onNotify
}: AppearanceSettingsPanelProps): React.JSX.Element {
  const isLight = appearance.theme === 'light'

  const dividerColor = isLight ? 'divide-slate-200' : 'divide-white/[0.07]'
  const primaryText = isLight ? 'text-slate-900' : 'text-slate-100'
  const subLabel = isLight ? 'text-slate-500' : 'text-slate-400'
  const trackBg = isLight ? 'vol-track-light' : 'vol-track-dark'
  const thumbSurface = isLight ? 'vol-pill-light' : 'vol-pill-dark'
  const themeIndex = isLight ? 1 : 0
  const fontIndex = Math.max(
    0,
    FONT_PRESETS.findIndex((font) => font.id === appearance.fontFamily)
  )

  function segmentTextClass(active: boolean): string {
    if (active) {
      return isLight ? 'text-slate-950' : 'text-white'
    }
    return isLight
      ? 'text-slate-600 hover:text-slate-900'
      : 'text-slate-400 hover:text-slate-200'
  }

  return (
    <div className={`flex flex-col divide-y ${dividerColor}`}>
      {/* 1. Tema */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-5">
        <div>
          <h2 className={`text-sm font-semibold sm:text-[15px] ${primaryText}`}>
            Tema de interfaz
          </h2>
          <p className={`mt-0.5 text-xs sm:text-[13px] ${subLabel}`}>Oscuro o claro</p>
        </div>

        <div className={`relative grid grid-cols-2 rounded-full p-1 ${trackBg}`}>
          <span
            aria-hidden="true"
            className={`vol-segment-thumb ${thumbSurface}`}
            style={{
              width: 'calc((100% - 8px) / 2)',
              transform: `translate3d(${themeIndex * 100}%, 0, 0)`
            }}
          />
          <button
            type="button"
            onClick={() => {
              if (isLight) {
                onUpdateAppearance({ ...appearance, theme: 'dark' })
                onNotify('Tema oscuro aplicado.')
              }
            }}
            className={`relative z-10 cursor-pointer rounded-full px-4 py-1.5 text-xs font-medium transition-[color,transform] duration-200 ease-[var(--ease-out)] active:scale-[0.98] sm:text-sm ${segmentTextClass(!isLight)}`}
          >
            Oscuro
          </button>
          <button
            type="button"
            onClick={() => {
              if (!isLight) {
                onUpdateAppearance({ ...appearance, theme: 'light' })
                onNotify('Tema claro aplicado.')
              }
            }}
            className={`relative z-10 cursor-pointer rounded-full px-4 py-1.5 text-xs font-medium transition-[color,transform] duration-200 ease-[var(--ease-out)] active:scale-[0.98] sm:text-sm ${segmentTextClass(isLight)}`}
          >
            Claro
          </button>
        </div>
      </div>

      {/* 2. Color de acento */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-5">
        <div>
          <h2 className={`text-sm font-semibold sm:text-[15px] ${primaryText}`}>Color de acento</h2>
          <p className={`mt-0.5 text-xs sm:text-[13px] ${subLabel}`}>
            Tono principal del workspace
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {ACCENT_PALETTES.map((palette) => {
            const active = appearance.accentColor === palette.id
            return (
              <button
                key={palette.id}
                type="button"
                onClick={() => {
                  onUpdateAppearance({ ...appearance, accentColor: palette.id })
                  onNotify(`Acento "${palette.name}" aplicado.`)
                }}
                className={`tactile-btn flex cursor-pointer items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium sm:text-sm ${
                  active
                    ? isLight
                      ? 'vol-pill-light text-slate-950'
                      : 'vol-pill-dark text-white'
                    : isLight
                      ? 'border border-slate-200/80 bg-white/50 text-slate-600 hover:bg-white hover:text-slate-900'
                      : 'border border-white/[0.08] bg-white/[0.03] text-slate-400 hover:bg-white/[0.07] hover:text-slate-200'
                }`}
              >
                <span className={`h-2.5 w-2.5 rounded-full ${palette.dotClass}`} />
                <span>{palette.name}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* 3. Tipografía */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-5">
        <div>
          <h2 className={`text-sm font-semibold sm:text-[15px] ${primaryText}`}>Tipografía</h2>
          <p className={`mt-0.5 text-xs sm:text-[13px] ${subLabel}`}>
            Fuente de interfaz y lectura
          </p>
        </div>

        <div className={`relative grid grid-cols-3 rounded-full p-1 ${trackBg}`}>
          <span
            aria-hidden="true"
            className={`vol-segment-thumb ${thumbSurface}`}
            style={{
              width: 'calc((100% - 8px) / 3)',
              transform: `translate3d(${fontIndex * 100}%, 0, 0)`
            }}
          />
          {FONT_PRESETS.map((font) => {
            const active = appearance.fontFamily === font.id
            return (
              <button
                key={font.id}
                type="button"
                onClick={() => {
                  onUpdateAppearance({ ...appearance, fontFamily: font.id })
                  onNotify(`Tipografía "${font.name}" aplicada.`)
                }}
                className={`relative z-10 cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition-[color,transform] duration-200 ease-[var(--ease-out)] active:scale-[0.98] sm:text-sm ${segmentTextClass(active)}`}
              >
                {font.name}
              </button>
            )
          })}
        </div>
      </div>

      {/* 4. Efecto cristal */}
      <div className="flex items-center justify-between gap-4 px-6 py-5">
        <div>
          <h2 className={`text-sm font-semibold sm:text-[15px] ${primaryText}`}>Efecto cristal</h2>
          <p className={`mt-0.5 text-xs sm:text-[13px] ${subLabel}`}>
            Desenfoque de fondo en paneles
          </p>
        </div>

        <SettingsSwitch
          checked={appearance.atmosphericBlur}
          onChange={(next) => {
            onUpdateAppearance({ ...appearance, atmosphericBlur: next })
            onNotify(next ? 'Efecto cristal activado.' : 'Efecto cristal desactivado.')
          }}
          isLight={isLight}
          label="Efecto cristal"
        />
      </div>
    </div>
  )
}
