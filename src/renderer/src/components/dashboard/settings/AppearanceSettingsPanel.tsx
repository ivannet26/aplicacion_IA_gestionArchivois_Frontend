import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Check, ChevronDown } from 'lucide-react'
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

const FONT_PRESETS: {
  id: WorkspaceFontId
  name: string
  subtitle: string
  previewStyle: CSSProperties
}[] = [
  {
    id: 'outfit-jakarta',
    name: 'Outfit',
    subtitle: 'Geométrica moderna',
    previewStyle: { fontFamily: "'Outfit', sans-serif" }
  },
  {
    id: 'manrope',
    name: 'Manrope',
    subtitle: 'Limpia y técnica',
    previewStyle: { fontFamily: "'Manrope', sans-serif" }
  },
  {
    id: 'system-compact',
    name: 'Sistema',
    subtitle: 'Nativa de Windows',
    previewStyle: { fontFamily: "'Segoe UI', system-ui, sans-serif" }
  },
  {
    id: 'perandory',
    name: 'Perandory',
    subtitle: 'Serif editorial en títulos',
    previewStyle: {
      fontFamily: "'Perandory', Georgia, serif",
      fontWeight: 400,
      letterSpacing: '0.05em'
    }
  }
]

export default function AppearanceSettingsPanel({
  appearance,
  onUpdateAppearance,
  onNotify
}: AppearanceSettingsPanelProps): React.JSX.Element {
  const isLight = appearance.theme === 'light'
  const [fontMenuOpen, setFontMenuOpen] = useState(false)
  const fontMenuRef = useRef<HTMLDivElement | null>(null)

  const dividerColor = isLight ? 'divide-slate-200' : 'divide-white/[0.07]'
  const primaryText = isLight ? 'text-slate-900' : 'text-slate-100'
  const subLabel = isLight ? 'text-slate-500' : 'text-slate-400'
  const trackBg = isLight ? 'vol-track-light' : 'vol-track-dark'
  const thumbSurface = isLight ? 'vol-pill-light' : 'vol-pill-dark'
  const themeIndex = isLight ? 1 : 0
  const selectedFont =
    FONT_PRESETS.find((font) => font.id === appearance.fontFamily) ?? FONT_PRESETS[0]

  useEffect(() => {
    if (!fontMenuOpen) return

    function handleMouseDown(event: MouseEvent): void {
      if (fontMenuRef.current && !fontMenuRef.current.contains(event.target as Node)) {
        setFontMenuOpen(false)
      }
    }

    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === 'Escape') {
        setFontMenuOpen(false)
      }
    }

    document.addEventListener('mousedown', handleMouseDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleMouseDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [fontMenuOpen])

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

        <div ref={fontMenuRef} className="relative">
          <button
            type="button"
            aria-haspopup="listbox"
            aria-expanded={fontMenuOpen}
            aria-label="Seleccionar tipografía"
            onClick={() => setFontMenuOpen((prev) => !prev)}
            className={`tactile-btn flex min-w-[230px] cursor-pointer items-center justify-between gap-3 rounded-2xl border px-3.5 py-2 text-left transition-[transform,border-color] duration-150 ease-[var(--ease-out)] active:scale-[0.98] ${
              isLight
                ? 'vol-well-light border-slate-200/90 text-slate-900 hover:border-slate-300'
                : 'vol-well-dark border-white/[0.08] text-slate-100 hover:border-white/[0.16]'
            }`}
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                style={selectedFont.previewStyle}
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-sm leading-none ${
                  isLight
                    ? 'bg-emerald-500/12 text-emerald-700'
                    : 'bg-emerald-500/15 text-emerald-300'
                }`}
              >
                Aa
              </span>
              <div className="min-w-0">
                <p className={`truncate text-xs font-semibold sm:text-sm ${primaryText}`}>
                  {selectedFont.name}
                </p>
                <p className={`truncate text-[11px] leading-tight ${subLabel}`}>
                  {selectedFont.subtitle}
                </p>
              </div>
            </div>
            <ChevronDown
              size={15}
              className={`shrink-0 transition-transform duration-200 ease-[var(--ease-out)] ${subLabel} ${
                fontMenuOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {fontMenuOpen && (
            <div
              role="listbox"
              aria-label="Opciones de tipografía"
              className={`surface-enter absolute top-full right-0 z-30 mt-2 w-72 rounded-2xl border p-1.5 backdrop-blur-xl ${
                isLight
                  ? 'border-slate-200 bg-white/95 shadow-xl shadow-slate-900/10'
                  : 'border-[var(--border-tonal-strong)] bg-[var(--surface-l2)]/95 shadow-2xl shadow-black/50'
              }`}
            >
              {FONT_PRESETS.map((font) => {
                const active = appearance.fontFamily === font.id
                return (
                  <button
                    key={font.id}
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => {
                      onUpdateAppearance({ ...appearance, fontFamily: font.id })
                      onNotify(`Tipografía "${font.name}" aplicada.`)
                      setFontMenuOpen(false)
                    }}
                    className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-left transition-[background-color,transform] duration-150 ease-[var(--ease-out)] active:scale-[0.98] ${
                      active
                        ? isLight
                          ? 'bg-emerald-500/12 text-slate-950'
                          : 'bg-emerald-500/15 text-white'
                        : isLight
                          ? 'text-slate-700 hover:bg-slate-100/80'
                          : 'text-slate-300 hover:bg-white/[0.06]'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        style={font.previewStyle}
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-sm leading-none ${
                          active
                            ? isLight
                              ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                              : 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300'
                            : isLight
                              ? 'border-slate-200 bg-slate-50 text-slate-700'
                              : 'border-white/[0.08] bg-white/[0.04] text-slate-200'
                        }`}
                      >
                        Aa
                      </span>
                      <div className="min-w-0">
                        <p
                          className={`truncate text-xs font-semibold sm:text-[13px] ${
                            active
                              ? primaryText
                              : isLight
                                ? 'text-slate-800'
                                : 'text-slate-200'
                          }`}
                        >
                          {font.name}
                        </p>
                        <p className={`truncate text-[11px] ${subLabel}`}>{font.subtitle}</p>
                      </div>
                    </div>

                    {active && (
                      <Check
                        size={15}
                        className={isLight ? 'shrink-0 text-emerald-600' : 'shrink-0 text-emerald-400'}
                      />
                    )}
                  </button>
                )
              })}
            </div>
          )}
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
