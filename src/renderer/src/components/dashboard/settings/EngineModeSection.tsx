import type { AIProviderMode } from '@renderer/types/aiSettings.types'
import type { SettingsToneClasses } from './settingsThemeClasses'

interface EngineModeSectionProps {
  mode: AIProviderMode
  apiModel: string
  localModelName: string
  onChangeMode: (mode: AIProviderMode) => void
  tones: SettingsToneClasses
}

const ENGINE_OPTIONS: readonly { id: AIProviderMode; label: string }[] = [
  { id: 'api', label: 'Cloud' },
  { id: 'local', label: 'Local' }
] as const

export default function EngineModeSection({
  mode,
  apiModel,
  localModelName,
  onChangeMode,
  tones
}: EngineModeSectionProps): React.JSX.Element {
  const modeIndex = mode === 'local' ? 1 : 0

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-5">
      <div>
        <h2 className={`text-sm font-semibold sm:text-[15px] ${tones.primaryText}`}>
          Motor de inferencia
        </h2>
        <p className={`font-mono mt-0.5 text-xs sm:text-[13px] ${tones.subLabel}`}>
          {mode === 'api' ? `Cloud · ${apiModel}` : `Local · ${localModelName}`}
        </p>
      </div>

      <div className={`relative grid grid-cols-2 rounded-full p-1 ${tones.trackBg}`}>
        <span
          aria-hidden="true"
          className={`vol-segment-thumb ${tones.thumbSurface}`}
          style={{
            width: 'calc((100% - 8px) / 2)',
            transform: `translate3d(${modeIndex * 100}%, 0, 0)`
          }}
        />
        {ENGINE_OPTIONS.map((option) => (
          <button
            key={option.id}
            type="button"
            onClick={() => onChangeMode(option.id)}
            className={`px-4 py-1.5 text-xs sm:text-sm ${tones.segmentBtnClass(mode === option.id)}`}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  )
}
