import { useEffect, useRef, useState } from 'react'
import { runCapriChat } from '@renderer/services/aiInferenceService'
import {
  DEFAULT_GM_VOICE_GLOSSARY,
  blobToBase64,
  playBase64Audio,
  speakWithBrowserFallback,
  stopActiveAudio,
  stripMarkdownForSpeech,
  synthesizeSpeechCloud,
  transcribeAudioCloud
} from '@renderer/services/aiVoiceService'
import type { AIModelSettings } from '@renderer/types/aiSettings.types'
import type { AssistantVoiceState } from '@renderer/types/dashboard.types'

interface UseCapriVoiceSessionOptions {
  aiSettings: AIModelSettings
}

function pickSupportedRecorderMimeType(): string {
  if (typeof MediaRecorder === 'undefined') return 'audio/webm'
  const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg']
  return candidates.find((type) => MediaRecorder.isTypeSupported(type)) ?? 'audio/webm'
}

export function useCapriVoiceSession({ aiSettings }: UseCapriVoiceSessionOptions) {
  const [prompt, setPrompt] = useState('')
  const [voiceState, setVoiceState] = useState<AssistantVoiceState>('idle')
  const [assistantReply, setAssistantReply] = useState<string | null>(null)
  const [replySource, setReplySource] = useState<string | null>(null)
  const [replyError, setReplyError] = useState<string | null>(null)
  const [isSending, setIsSending] = useState(false)
  const [isTranscribing, setIsTranscribing] = useState(false)
  const [isPlayingAudio, setIsPlayingAudio] = useState(false)
  const [listenSeconds, setListenSeconds] = useState(0)

  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const mediaStreamRef = useRef<MediaStream | null>(null)
  const audioChunksRef = useRef<Blob[]>([])
  const mountedRef = useRef(true)

  const isListening = voiceState === 'listening'
  const isSpeaking = voiceState === 'speaking' || isPlayingAudio

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      stopMediaStream()
      stopActiveAudio()
    }
  }, [])

  useEffect(() => {
    if (!isListening) return
    const timer = window.setInterval(() => {
      setListenSeconds((prev) => prev + 1)
    }, 1000)
    return () => window.clearInterval(timer)
  }, [isListening])

  function stopMediaStream(): void {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop()
      } catch {
        // Ignora si el recorder ya se detuvo.
      }
    }
    mediaRecorderRef.current = null

    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop())
      mediaStreamRef.current = null
    }
  }

  async function speakReplyText(text: string): Promise<void> {
    const cleanText = stripMarkdownForSpeech(text)
    if (!cleanText) return

    setIsPlayingAudio(true)
    setVoiceState('speaking')

    try {
      const tts = await synthesizeSpeechCloud({
        text: cleanText,
        voiceProfile: aiSettings.voiceProfile,
        modelId: aiSettings.activeTtsModelId ?? undefined
      })
      if (!mountedRef.current) return
      await playBase64Audio(tts.audioBase64, tts.mimeType, aiSettings.voiceSpeed, {
        volume: aiSettings.voiceVolume ?? 0.8,
        onEnded: () => {
          if (!mountedRef.current) return
          setIsPlayingAudio(false)
          setVoiceState('idle')
        },
        onError: () => {
          if (!mountedRef.current) return
          setIsPlayingAudio(false)
          setVoiceState('idle')
        }
      })
    } catch (err: unknown) {
      if (!mountedRef.current) return
      const detail = err instanceof Error ? err.message : String(err)
      setReplyError(`TTS Cloud ERROR (fallback navegador activo): ${detail}`)
      speakWithBrowserFallback(cleanText, aiSettings.voiceSpeed, {
        volume: aiSettings.voiceVolume ?? 0.8,
        onEnded: () => {
          if (!mountedRef.current) return
          setIsPlayingAudio(false)
          setVoiceState('idle')
        }
      })
    }
  }

  async function sendInstruction(text: string, options?: { autoSpeak?: boolean }): Promise<void> {
    const clean = text.trim()
    if (!clean || isSending) return

    stopActiveAudio()
    setIsPlayingAudio(false)
    setReplyError(null)
    setAssistantReply(null)
    setReplySource(null)
    setIsSending(true)
    setVoiceState('speaking')

    try {
      const res = await runCapriChat(aiSettings, [{ role: 'user', content: clean }])
      if (!mountedRef.current) return

      const engineLabel =
        res.engine === 'cloud'
          ? `Cloud · ${res.modelId}`
          : res.engine === 'local-fallback'
            ? `Respaldo local · ${res.modelId}`
            : `Local · ${res.modelId}`
      const baseSource = `${engineLabel} · ${res.latencyMs} ms`
      setReplySource(
        res.engine === 'local-fallback' && res.fallbackReason
          ? `${baseSource} · Cloud falló (${aiSettings.apiModel}): ${res.fallbackReason}`
          : baseSource
      )
      setAssistantReply(res.reply)

      if (options?.autoSpeak) {
        await speakReplyText(res.reply)
      } else {
        setVoiceState('idle')
      }
    } catch (err: unknown) {
      if (!mountedRef.current) return
      setReplyError(
        err instanceof Error ? err.message : 'No se pudo obtener respuesta de Capri.'
      )
      setVoiceState('idle')
    } finally {
      if (mountedRef.current) {
        setIsSending(false)
      }
    }
  }

  async function processRecordedAudio(blob: Blob, mimeType: string): Promise<void> {
    if (blob.size < 256) {
      setReplyError('El audio grabado fue demasiado corto. Intenta hablar un segundo más.')
      setVoiceState('idle')
      return
    }

    setIsTranscribing(true)
    setReplyError(null)
    setVoiceState('speaking')

    try {
      const audioBase64 = await blobToBase64(blob)
      const stt = await transcribeAudioCloud({
        audioBase64,
        mimeType,
        glossaryHint: DEFAULT_GM_VOICE_GLOSSARY,
        modelId: aiSettings.activeSttModelId ?? undefined
      })
      if (!mountedRef.current) return

      const transcript = stt.transcript.trim()
      setPrompt(transcript)
      setIsTranscribing(false)

      if (!transcript) {
        setReplyError('No se detectaron palabras claras en la grabación.')
        setVoiceState('idle')
        return
      }

      setPrompt('')
      await sendInstruction(transcript, { autoSpeak: true })
    } catch (err: unknown) {
      if (!mountedRef.current) return
      setIsTranscribing(false)
      setVoiceState('idle')
      setReplyError(
        err instanceof Error
          ? err.message
          : 'No se pudo transcribir el audio con el servicio de voz.'
      )
    }
  }

  function handleToggleListen(): void {
    if (isSending || isTranscribing) return

    if (isListening) {
      setListenSeconds(0)
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop()
      } else {
        stopMediaStream()
        setVoiceState('idle')
      }
      return
    }

    stopActiveAudio()
    setIsPlayingAudio(false)
    setListenSeconds(0)
    setAssistantReply(null)
    setReplySource(null)
    setReplyError(null)

    if (!navigator.mediaDevices?.getUserMedia) {
      setReplyError('Este dispositivo no tiene soporte para captura de micrófono.')
      return
    }

    void navigator.mediaDevices
      .getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      })
      .then((stream) => {
        if (!mountedRef.current) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }

        mediaStreamRef.current = stream
        audioChunksRef.current = []
        const mimeType = pickSupportedRecorderMimeType()
        const recorder = new MediaRecorder(stream, { mimeType })
        mediaRecorderRef.current = recorder

        recorder.ondataavailable = (event: BlobEvent) => {
          if (event.data && event.data.size > 0) {
            audioChunksRef.current.push(event.data)
          }
        }

        recorder.onstop = () => {
          const recordedChunks = [...audioChunksRef.current]
          audioChunksRef.current = []
          const effectiveMime = recorder.mimeType || mimeType
          if (mediaStreamRef.current) {
            mediaStreamRef.current.getTracks().forEach((track) => track.stop())
            mediaStreamRef.current = null
          }
          mediaRecorderRef.current = null

          const audioBlob = new Blob(recordedChunks, { type: effectiveMime })
          void processRecordedAudio(audioBlob, effectiveMime)
        }

        recorder.start()
        setVoiceState('listening')
      })
      .catch(() => {
        stopMediaStream()
        setVoiceState('idle')
        setReplyError(
          'No se pudo acceder al micrófono. Verifica los permisos de audio del sistema.'
        )
      })
  }

  function handleSubmitPrompt(e: React.FormEvent): void {
    e.preventDefault()
    const clean = prompt.trim()
    if (!clean || isSending || isTranscribing) return
    setPrompt('')
    void sendInstruction(clean, { autoSpeak: false })
  }

  function handleToggleReplyAudio(): void {
    if (isPlayingAudio) {
      stopActiveAudio()
      setIsPlayingAudio(false)
      setVoiceState('idle')
      return
    }
    if (assistantReply) {
      void speakReplyText(assistantReply)
    }
  }

  return {
    prompt,
    setPrompt,
    voiceState,
    isListening,
    isSpeaking,
    isSending,
    isTranscribing,
    isPlayingAudio,
    assistantReply,
    replySource,
    replyError,
    listenSeconds,
    handleToggleListen,
    handleSubmitPrompt,
    handleToggleReplyAudio
  }
}
