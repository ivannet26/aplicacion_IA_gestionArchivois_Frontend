import SettingsSwitch from './SettingsSwitch'
import type {
  LocalVoiceInstallStatus,
  LocalVoiceProgressEvent,
  VoicePreviewStatus
} from '@renderer/hooks/useVoicePreview'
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
  localVoiceStatus?: LocalVoiceInstallStatus | null
  installingVoice?: boolean
  voiceInstallProgress?: LocalVoiceProgressEvent | null
  onToggleFallback: (next: boolean) => void
  onChangePipeline: (mode: VoicePipelineMode) => void
  onChangeVoiceProfile: (profile: AIModelSettings['voiceProfile']) => void
  onChangeVoiceSpeed: (speed: number) => void
  onChangeVoiceVolume: (volume: number) => void
  onTestVoice: () => void
  onInstallLocalVoice?: () => void
  onCancelLocalVoiceInstall?: () => void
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
  localVoiceStatus,
  installingVoice = false,
  voiceInstallProgress,
  onToggleFallback,
  onChangePipeline,
  onChangeVoiceProfile,
  onChangeVoiceSpeed,
  onChangeVoiceVolume,
  onTestVoice,
  onInstallLocalVoice,
  onCancelLocalVoiceInstall,
  tones
}: VoiceSettingsSectionProps): React.JSX.Element {
  const hasSelectedLocalVoice = Boolean(localVoiceStatus?.installedVoices.includes(voiceProfile))
  const isLocalVoiceFullyReady = Boolean(localVoiceStatus?.ready && hasSelectedLocalVoice)
  const installButtonLabel = isLocalVoiceFullyReady
    ? `Kit offline listo (${voiceProfile})`
    : localVoiceStatus?.hasWhisperBin &&
        localVoiceStatus?.hasWhisperModel &&
        localVoiceStatus?.hasPiperBin
      ? `Descargar voz ${voiceProfile}`
      : 'Instalar kit offline'

  const progressStageLabels: Record<LocalVoiceProgressEvent['stage'], string> = {
    'whisper-bin': 'Motor Whisper',
    'whisper-model': 'Modelo Whisper Small',
    'piper-bin': 'Motor Piper TTS',
    'piper-voice': `Voz ${voiceProfile}`
  }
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
                Gemini Live (Próximamente)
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

        {voicePipelineMode === 'local-cpu-unified' && (
          <div
            className={`flex flex-col gap-3 rounded-xl border px-4 py-3.5 ${
              tones.isLight
                ? 'border-slate-200 bg-slate-50/70'
                : 'border-white/[0.08] bg-white/[0.02]'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className={`text-xs font-semibold sm:text-[13px] ${tones.primaryText}`}>
                  Kit de voz local offline (Whisper.cpp + Piper TTS)
                </p>
                <p className={`mt-0.5 truncate font-mono text-[11px] ${tones.subLabel}`}>
                  {localVoiceStatus?.directory
                    ? `Carpeta: ${localVoiceStatus.directory}`
                    : 'Escaneando carpeta de modelos locales...'}
                </p>
              </div>

              <div className="flex items-center gap-2">
                {installingVoice ? (
                  <button
                    type="button"
                    onClick={() => void onCancelLocalVoiceInstall?.()}
                    className={`tactile-btn cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium ${
                      tones.isLight
                        ? 'border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100'
                        : 'border-rose-500/35 bg-rose-500/15 text-rose-300 hover:bg-rose-500/25'
                    }`}
                  >
                    Cancelar
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isLocalVoiceFullyReady}
                    onClick={() => void onInstallLocalVoice?.()}
                    className={`tactile-btn rounded-full px-3.5 py-1.5 text-xs font-medium ${
                      isLocalVoiceFullyReady
                        ? tones.isLight
                          ? 'cursor-default border border-emerald-300 bg-emerald-50 text-emerald-700'
                          : 'cursor-default border border-emerald-500/35 bg-emerald-500/15 text-emerald-300'
                        : `cursor-pointer ${tones.quietBtn}`
                    }`}
                  >
                    {installButtonLabel}
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-2 text-[11px] font-medium">
              {[
                { label: 'Whisper Bin', ok: Boolean(localVoiceStatus?.hasWhisperBin) },
                { label: 'Whisper Small', ok: Boolean(localVoiceStatus?.hasWhisperModel) },
                { label: 'Piper + eSpeak', ok: Boolean(localVoiceStatus?.hasPiperBin) },
                { label: `Voz ${voiceProfile}`, ok: hasSelectedLocalVoice }
              ].map((pill) => (
                <span
                  key={pill.label}
                  className={`rounded-full border px-2.5 py-0.5 ${
                    pill.ok
                      ? tones.isLight
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                        : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                      : tones.isLight
                        ? 'border-slate-300 bg-white text-slate-600'
                        : 'border-white/10 bg-white/[0.04] text-slate-400'
                  }`}
                >
                  {pill.ok ? '✓ ' : '○ '}
                  {pill.label}
                </span>
              ))}
            </div>

            {installingVoice && voiceInstallProgress && (
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className={`truncate font-medium ${tones.subLabel}`}>
                    {progressStageLabels[voiceInstallProgress.stage]} ·{' '}
                    {voiceInstallProgress.detail || voiceInstallProgress.status}
                  </span>
                  <span className={`font-mono tabular-data font-semibold ${tones.primaryText}`}>
                    {voiceInstallProgress.progress}%
                  </span>
                </div>
                <div
                  className={`h-1.5 w-full overflow-hidden rounded-full ${
                    tones.isLight ? 'bg-slate-200' : 'bg-white/10'
                  }`}
                >
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-[width] duration-200"
                    style={{ width: `${Math.min(100, Math.max(2, voiceInstallProgress.progress))}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        )}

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
