import { useCallback, useEffect, useRef, useState } from 'react'
import {
  playBase64Audio,
  speakWithBrowserFallback,
  stopActiveAudio,
  synthesizeSpeech
} from '@renderer/services/aiVoiceService'
import type { AIModelSettings, VoicePipelineMode } from '@renderer/types/aiSettings.types'

type LocalVoiceBridge = NonNullable<Window['localVoiceBridge']>
export type LocalVoiceInstallStatus = Awaited<ReturnType<LocalVoiceBridge['getStatus']>>
export type LocalVoiceProgressEvent = Parameters<
  Parameters<LocalVoiceBridge['onInstallProgress']>[0]
>[0]

export type VoicePreviewStatus = { kind: 'ok' | 'error'; message: string } | null

interface UseVoicePreviewOptions {
  formState: AIModelSettings
  setFormState: React.Dispatch<React.SetStateAction<AIModelSettings>>
  modelsStoragePath?: string
}

const PREVIEW_SAMPLE_TEXT =
  'Hola, soy Capri de GM Ingenieros. Expediente técnico de Huancasancos y Proyecto Chachapoyas listos.'

export function useVoicePreview({
  formState,
  setFormState,
  modelsStoragePath
}: UseVoicePreviewOptions) {
  const [testingVoice, setTestingVoice] = useState(false)
  const [voiceStatus, setVoiceStatus] = useState<VoicePreviewStatus>(null)
  const [localVoiceStatus, setLocalVoiceStatus] = useState<LocalVoiceInstallStatus | null>(null)
  const [installingVoice, setInstallingVoice] = useState(false)
  const [voiceInstallProgress, setVoiceInstallProgress] =
    useState<LocalVoiceProgressEvent | null>(null)
  const mountedRef = useRef(true)

  const refreshLocalVoiceStatus = useCallback(async () => {
    const bridge = window.localVoiceBridge
    if (!bridge) return
    try {
      const status = await bridge.getStatus(modelsStoragePath || undefined)
      if (mountedRef.current) {
        setLocalVoiceStatus(status)
      }
    } catch {
      // Ignora fallos puntuales de escaneo inicial si la carpeta aún no está accesible.
    }
  }, [modelsStoragePath])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      stopActiveAudio()
    }
  }, [])

  useEffect(() => {
    void refreshLocalVoiceStatus()
  }, [refreshLocalVoiceStatus, formState.voicePipelineMode, formState.voiceProfile])

  useEffect(() => {
    const bridge = window.localVoiceBridge
    if (!bridge) return
    const unsubscribe = bridge.onInstallProgress((event) => {
      if (!mountedRef.current) return
      setVoiceInstallProgress(event)
      if (event.status === 'ready' || event.status === 'cancelled' || event.status === 'error') {
        void refreshLocalVoiceStatus()
      }
    })
    return unsubscribe
  }, [refreshLocalVoiceStatus])

  function handleTestVoice(): void {
    if (testingVoice) {
      stopActiveAudio()
      setTestingVoice(false)
      return
    }

    const isLocalMode = formState.voicePipelineMode === 'local-cpu-unified'
    const engineTag = isLocalMode ? 'Local' : 'Cloud'

    setTestingVoice(true)
    setVoiceStatus(null)

    void synthesizeSpeech(formState, {
      text: PREVIEW_SAMPLE_TEXT,
      voiceProfile: formState.voiceProfile,
      directory: modelsStoragePath || undefined
    })
      .then((res) => {
        if (mountedRef.current) {
          setVoiceStatus({
            kind: 'ok',
            message: `TTS ${engineTag} OK · provider=${res.provider} · model=${res.modelId} · voice=${res.voiceName} · mime=${res.mimeType} · latency=${res.latencyMs}ms`
          })
        }
        return playBase64Audio(res.audioBase64, res.mimeType, formState.voiceSpeed, {
          volume: formState.voiceVolume ?? 0.8,
          onEnded: () => {
            if (mountedRef.current) setTestingVoice(false)
          },
          onError: () => {
            if (mountedRef.current) {
              setTestingVoice(false)
              setVoiceStatus({
                kind: 'error',
                message: `Audio playback failed (mime=${res.mimeType}, model=${res.modelId}).`
              })
            }
          }
        })
      })
      .catch((err: unknown) => {
        const detail = err instanceof Error ? err.message : String(err)
        if (mountedRef.current) {
          setVoiceStatus({
            kind: 'error',
            message: `TTS ${engineTag} ERROR (fallback navegador activo) · model=${isLocalMode ? formState.voiceProfile : (formState.activeTtsModelId ?? 'default')}: ${detail}`
          })
        }
        speakWithBrowserFallback(PREVIEW_SAMPLE_TEXT, formState.voiceSpeed, {
          volume: formState.voiceVolume ?? 0.8,
          onEnded: () => {
            if (mountedRef.current) setTestingVoice(false)
          }
        })
      })
  }

  async function handleInstallLocalVoice(): Promise<void> {
    const bridge = window.localVoiceBridge
    if (!bridge) {
      setVoiceStatus({
        kind: 'error',
        message: 'Instalación offline solo disponible dentro de Electron (localVoiceBridge ausente).'
      })
      return
    }
    if (installingVoice) return

    setInstallingVoice(true)
    setVoiceStatus(null)
    setVoiceInstallProgress({
      stage: 'whisper-bin',
      progress: 0,
      downloadedBytes: 0,
      totalBytes: 0,
      status: 'downloading',
      detail: 'Preparando instalación de Whisper.cpp y Piper TTS...'
    })

    try {
      const res = await bridge.install({
        directory: modelsStoragePath || undefined,
        voiceProfile: formState.voiceProfile
      })
      if (!mountedRef.current) return
      if (res.status) {
        setLocalVoiceStatus(res.status)
      }
      setVoiceStatus({
        kind: res.ok ? 'ok' : 'error',
        message: res.message
      })
    } catch (err: unknown) {
      if (!mountedRef.current) return
      const detail = err instanceof Error ? err.message : String(err)
      setVoiceStatus({
        kind: 'error',
        message: `Error inesperado instalando kit de voz local: ${detail}`
      })
    } finally {
      if (mountedRef.current) {
        setInstallingVoice(false)
      }
    }
  }

  async function handleCancelLocalVoiceInstall(): Promise<void> {
    const bridge = window.localVoiceBridge
    if (!bridge) return
    try {
      const res = await bridge.cancelInstall()
      if (mountedRef.current) {
        setVoiceStatus({
          kind: res.ok ? 'ok' : 'error',
          message: res.message
        })
      }
    } catch (err: unknown) {
      if (mountedRef.current) {
        setVoiceStatus({
          kind: 'error',
          message: err instanceof Error ? err.message : String(err)
        })
      }
    }
  }

  function handleVoicePipelineChange(mode: VoicePipelineMode): void {
    setFormState((prev) => ({
      ...prev,
      voicePipelineMode: mode,
      voiceEngine:
        mode === 'local-cpu-unified'
          ? 'whisper-piper-local'
          : mode === 'gemini-live'
            ? 'gemini-live'
            : 'elevenlabs'
    }))
  }

  return {
    testingVoice,
    voiceStatus,
    localVoiceStatus,
    installingVoice,
    voiceInstallProgress,
    handleTestVoice,
    handleInstallLocalVoice,
    handleCancelLocalVoiceInstall,
    handleVoicePipelineChange
  }
}
