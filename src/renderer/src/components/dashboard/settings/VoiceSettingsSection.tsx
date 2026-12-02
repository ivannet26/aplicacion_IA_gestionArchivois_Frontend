import SettingsSwitch from './SettingsSwitch'
import type { VoicePreviewStatus } from '@renderer/hooks/useVoicePreview'
import type { AIModelSettings, VoicePipelineMode } from '@renderer/types/aiSettings.types'
import type { SettingsToneClasses } from './settingsThemeClasses'

interface VoiceSettingsSectionProps {
  autoFallbackToLocalOnQuota: boolean
  voicePipelineMode: VoicePipelineMode
  voiceProfile: AIModelSettings['voiceProfile']
  voiceSpeed: number
  voiceVolume: number
  testingVoice: boolean
  voiceStatus?: VoicePreviewStatus
  onToggleFallback: (next: boolean) => void
  onChangePipeline: (mode: VoicePipelineMode) => void
  onChangeVoiceProfile: (profile: AIModelSettings['voiceProfile']) => void
  onChangeVoiceSpeed: (speed: number) => void
  onChangeVoiceVolume: (volume: number) => void
  onTestVoice: () => void
  tones: SettingsToneClasses
}

export default function VoiceSettingsSection({
  autoFallbackToLocalOnQuota,
  voicePipelineMode,
  voiceProfile,
  voiceSpeed,
  voiceVolume,
  testingVoice,
  voiceStatus,
  onToggleFallback,
  onChangePipeline,
  onChangeVoiceProfile,
  onChangeVoiceSpeed,
  onChangeVoiceVolume,
  onTestVoice,
  tones
}: VoiceSettingsSectionProps): React.JSX.Element {
  return (
    <>
      <div className="flex items-center justify-between gap-4 px-6 py-5">
        <div>
          <p className={`text-sm font-semibold sm:text-[15px] ${tones.primaryText}`}>
            Respaldo local automático
          </p>
          <p className={`mt-0.5 text-xs sm:text-[13px] ${tones.subLabel}`}>
            Usa Qwen 3.5 local si se agota la cuota Cloud
          </p>
        </div>
        <SettingsSwitch
          checked={autoFallbackToLocalOnQuota}
          onChange={onToggleFallback}
          isLight={tones.isLight}
          label="Respaldo local automático"
        />
      </div>

      <div className="flex flex-col gap-5 px-6 py-5">
        <div className="flex items-center justify-between gap-4">
          <h2 className={`text-sm font-semibold sm:text-[15px] ${tones.primaryText}`}>Voz</h2>
          <button
            type="button"
            onClick={onTestVoice}
            className={`tactile-btn cursor-pointer rounded-full px-4 py-1.5 text-xs font-medium sm:text-sm ${tones.quietBtn}`}
          >
            {testingVoice ? 'Probando...' : 'Probar audio'}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className={`mb-2 block text-xs font-medium sm:text-[13px] ${tones.subLabel}`}>
              Motor
            </label>
            <select
              value={voicePipelineMode}
              onChange={(e) => onChangePipeline(e.target.value as VoicePipelineMode)}
              className={`w-full rounded-xl px-3.5 py-2 text-xs font-medium focus:outline-none sm:text-sm ${tones.inputSurface}`}
            >
              <option value="local-cpu-unified" className={tones.optionClass}>
                Local CPU (Whisper + Piper)
              </option>
              <option value="cloud-stt-tts" className={tones.optionClass}>
                Cloud API
              </option>
              <option value="gemini-live" className={tones.optionClass}>
                Gemini Live
              </option>
            </select>
          </div>

          <div>
            <label className={`mb-2 block text-xs font-medium sm:text-[13px] ${tones.subLabel}`}>
              Voz
            </label>
            <select
              value={voiceProfile}
              onChange={(e) =>
                onChangeVoiceProfile(e.target.value as AIModelSettings['voiceProfile'])
              }
              className={`w-full rounded-xl px-3.5 py-2 text-xs font-medium focus:outline-none sm:text-sm ${tones.inputSurface}`}
            >
              <option value="capri-es" className={tones.optionClass}>
                Capri
              </option>
              <option value="jarvis-es" className={tones.optionClass}>
                Jarvis
              </option>
              <option value="clara-es" className={tones.optionClass}>
                Clara
              </option>
            </select>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between text-xs sm:text-[13px]">
              <span className={`font-medium ${tones.subLabel}`}>Velocidad</span>
              <span className={`font-mono tabular-data font-medium ${tones.primaryText}`}>
                {voiceSpeed.toFixed(2).replace(/\.?0+$/, '')}x
              </span>
            </div>
            <input
              type="range"
              min="0.8"
              max="1.4"
              step="0.05"
              value={voiceSpeed}
              onChange={(e) => onChangeVoiceSpeed(parseFloat(e.target.value))}
              className="mt-3 h-1.5 w-full cursor-pointer accent-emerald-500"
            />
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between text-xs sm:text-[13px]">
              <span className={`font-medium ${tones.subLabel}`}>Volumen</span>
              <span className={`font-mono tabular-data font-medium ${tones.primaryText}`}>
                {Math.round(voiceVolume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={voiceVolume}
              onChange={(e) => onChangeVoiceVolume(parseFloat(e.target.value))}
              className="mt-3 h-1.5 w-full cursor-pointer accent-emerald-500"
            />
          </div>
        </div>

        {voiceStatus && (
          <div
            role="status"
            className={`select-text break-words rounded-xl border px-3.5 py-2.5 font-mono text-xs leading-relaxed ${
              voiceStatus.kind === 'error'
                ? tones.isLight
                  ? 'border-rose-300 bg-rose-50 text-rose-800'
                  : 'border-rose-500/35 bg-rose-500/10 text-rose-300'
                : tones.isLight
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                  : 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
            }`}
          >
            {voiceStatus.message}
          </div>
        )}
      </div>
    </>
  )
}
