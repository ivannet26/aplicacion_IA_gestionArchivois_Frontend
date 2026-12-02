import { apiRequest } from '@renderer/services/apiClient'
import type {
  AiSttRequestDto,
  AiSttResponseDto,
  AiTtsRequestDto,
  AiTtsResponseDto
} from '@renderer/types/aiSettings.types'

export const DEFAULT_GM_VOICE_GLOSSARY =
  'GM Ingenieros, Capri, Huancasancos, Chachapoyas, Chagual, Puno, Anexo 11, expediente técnico, metrados, AutoLISP, DWG, partidas estructurales, valorización, memoria descriptiva, cronograma'

let activeAudioElement: HTMLAudioElement | null = null
let sharedAudioContext: AudioContext | null = null
let activeGainNode: GainNode | null = null
let activeCleanupGraph: (() => void) | null = null

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (sharedAudioContext && sharedAudioContext.state !== 'closed') {
    return sharedAudioContext
  }
  const AudioCtx =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioCtx) return null
  sharedAudioContext = new AudioCtx()
  return sharedAudioContext
}

export async function transcribeAudioCloud(
  payload: AiSttRequestDto
): Promise<AiSttResponseDto> {
  return apiRequest<AiSttResponseDto>('/ai/stt', {
    method: 'POST',
    body: JSON.stringify(payload)
  })
}

export async function synthesizeSpeechCloud(
  payload: AiTtsRequestDto
): Promise<AiTtsResponseDto> {
  return apiRequest<AiTtsResponseDto>('/ai/tts', {
    method: 'POST',
    body: JSON.stringify(payload)
  })
}

export function stripMarkdownForSpeech(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^\s*#{1,6}\s+/gm, '')
    .replace(/^\s*[-*•]\s+/gm, '')
    .replace(/\*{1,3}([^*]+)\*{1,3}/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolveBase64, rejectBase64) => {
    const reader = new FileReader()
    reader.onloadend = () => {
      const result = reader.result
      if (typeof result !== 'string') {
        rejectBase64(new Error('No se pudo codificar el audio grabado.'))
        return
      }
      const base64 = result.includes(',') ? result.split(',', 2)[1] : result
      resolveBase64(base64)
    }
    reader.onerror = () => rejectBase64(new Error('Error leyendo el buffer de audio.'))
    reader.readAsDataURL(blob)
  })
}

function clampVolume(volume?: number): number {
  return Math.min(1, Math.max(0, typeof volume === 'number' && Number.isFinite(volume) ? volume : 0.8))
}

export function setActiveAudioVolume(volume: number): void {
  const v = clampVolume(volume)
  if (activeGainNode && sharedAudioContext) {
    activeGainNode.gain.setTargetAtTime(v, sharedAudioContext.currentTime, 0.015)
  } else if (activeAudioElement) {
    activeAudioElement.volume = v
  }
}

export function stopActiveAudio(): void {
  if (activeCleanupGraph) {
    activeCleanupGraph()
    activeCleanupGraph = null
  }
  activeGainNode = null

  if (activeAudioElement) {
    try {
      activeAudioElement.pause()
      activeAudioElement.src = ''
    } catch {
      // Ignora errores al detener un elemento de audio ya liberado.
    }
    activeAudioElement = null
  }
  if (typeof window !== 'undefined' && window.speechSynthesis) {
    window.speechSynthesis.cancel()
  }
}

export async function playBase64Audio(
  audioBase64: string,
  mimeType: string,
  playbackRate = 1.0,
  callbacks?: { volume?: number; onEnded?: () => void; onError?: () => void }
): Promise<HTMLAudioElement> {
  stopActiveAudio()

  const cleanMime = mimeType.split(';', 1)[0].trim() || 'audio/wav'
  const audio = new Audio(`data:${cleanMime};base64,${audioBase64}`)
  const clampedRate = Math.min(1.6, Math.max(0.7, playbackRate || 1.0))
  audio.playbackRate = clampedRate
  audio.preservesPitch = true
  activeAudioElement = audio

  const targetVolume = clampVolume(callbacks?.volume)
  try {
    const ctx = getAudioContext()
    if (ctx) {
      if (ctx.state === 'suspended') {
        await ctx.resume()
      }
      const source = ctx.createMediaElementSource(audio)
      const deEsser = ctx.createBiquadFilter()
      deEsser.type = 'peaking'
      deEsser.frequency.value = 4800
      deEsser.Q.value = 1.0
      deEsser.gain.value = -7

      const lowPass = ctx.createBiquadFilter()
      lowPass.type = 'lowpass'
      lowPass.frequency.value = 5200
      lowPass.Q.value = 0.707

      const gainNode = ctx.createGain()
      gainNode.gain.value = targetVolume

      source.connect(deEsser)
      deEsser.connect(lowPass)
      lowPass.connect(gainNode)
      gainNode.connect(ctx.destination)

      audio.volume = 1
      activeGainNode = gainNode
      activeCleanupGraph = () => {
        for (const node of [source, deEsser, lowPass, gainNode]) {
          try {
            node.disconnect()
          } catch {
            // Ignora errores si el nodo ya fue desconectado.
          }
        }
      }
    } else {
      audio.volume = targetVolume
    }
  } catch {
    activeGainNode = null
    activeCleanupGraph = null
    audio.volume = targetVolume
  }

  audio.onended = () => {
    if (activeAudioElement === audio) {
      activeCleanupGraph?.()
      activeCleanupGraph = null
      activeGainNode = null
      activeAudioElement = null
    }
    callbacks?.onEnded?.()
  }

  audio.onerror = () => {
    if (activeAudioElement === audio) {
      activeCleanupGraph?.()
      activeCleanupGraph = null
      activeGainNode = null
      activeAudioElement = null
    }
    callbacks?.onError?.()
  }

  await audio.play()
  return audio
}

export function speakWithBrowserFallback(
  text: string,
  playbackRate = 1.0,
  callbacks?: { volume?: number; onEnded?: () => void }
): void {
  stopActiveAudio()
  const synth: SpeechSynthesis | undefined = window.speechSynthesis
  if (!synth || typeof SpeechSynthesisUtterance === 'undefined') {
    callbacks?.onEnded?.()
    return
  }

  const utterance = new SpeechSynthesisUtterance(stripMarkdownForSpeech(text))
  utterance.lang = 'es-PE'
  utterance.rate = Math.min(1.6, Math.max(0.7, playbackRate || 1.0))
  utterance.volume = clampVolume(callbacks?.volume)
  utterance.onend = () => callbacks?.onEnded?.()
  utterance.onerror = () => callbacks?.onEnded?.()
  synth.speak(utterance)
}
