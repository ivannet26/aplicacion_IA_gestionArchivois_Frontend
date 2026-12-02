import { useEffect, useRef, useState } from 'react'
import {
  playBase64Audio,
  speakWithBrowserFallback,
  stopActiveAudio,
  synthesizeSpeechCloud
} from '@renderer/services/aiVoiceService'
import type { AIModelSettings, VoicePipelineMode } from '@renderer/types/aiSettings.types'

export type VoicePreviewStatus = { kind: 'ok' | 'error'; message: string } | null

interface UseVoicePreviewOptions {
  formState: AIModelSettings
  setFormState: React.Dispatch<React.SetStateAction<AIModelSettings>>
}

const PREVIEW_SAMPLE_TEXT =
  'Hola, soy Capri de GM Ingenieros. Expediente técnico de Huancasancos y Proyecto Chachapoyas listos.'

export function useVoicePreview({ formState, setFormState }: UseVoicePreviewOptions) {
  const [testingVoice, setTestingVoice] = useState(false)
  const [voiceStatus, setVoiceStatus] = useState<VoicePreviewStatus>(null)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      stopActiveAudio()
    }
  }, [])

  function handleTestVoice(): void {
    if (testingVoice) {
      stopActiveAudio()
      setTestingVoice(false)
      return
    }

    setTestingVoice(true)
    setVoiceStatus(null)

    void synthesizeSpeechCloud({
      text: PREVIEW_SAMPLE_TEXT,
      voiceProfile: formState.voiceProfile,
      modelId: formState.activeTtsModelId ?? undefined
    })
      .then((res) => {
        if (mountedRef.current) {
          setVoiceStatus({
            kind: 'ok',
            message: `TTS Cloud OK · provider=${res.provider} · model=${res.modelId} · voice=${res.voiceName} · mime=${res.mimeType} · latency=${res.latencyMs}ms`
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
            message: `TTS Cloud ERROR (fallback navegador activo) · model=${formState.activeTtsModelId ?? 'default'}: ${detail}`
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
    handleTestVoice,
    handleVoicePipelineChange
  }
}
