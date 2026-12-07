import { apiRequest } from '@renderer/services/apiClient'
import { loadGeneralSettings } from '@renderer/services/clientSettingsStorage'
import type {
  AIModelSettings,
  AiSttRequestDto,
  AiSttResponseDto,
  AiTtsRequestDto,
  AiTtsResponseDto,
  CloudAiProvider
} from '@renderer/types/aiSettings.types'

export interface UnifiedSttResult {
  transcript: string
  provider: CloudAiProvider | 'local-whisper'
  modelId: string
  latencyMs: number
}

export interface UnifiedTtsResult {
  audioBase64: string
  mimeType: string
  provider: CloudAiProvider | 'local-piper'
  modelId: string
  voiceName: string
  latencyMs: number
}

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
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/^\s*#{1,6}\s+/gm, '')
    .replace(/^\s*[-*•]\s+/gm, '')
    .replace(/\*{1,3}([^*]+)\*{1,3}/g, '$1')
    .replace(/_{1,3}([^_]+)_{1,3}/g, '$1')
    .replace(/[*`]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export function splitTextForStreamingSpeech(rawText: string): string[] {
  const clean = stripMarkdownForSpeech(rawText)
  if (!clean) return []

  const rawSentences = clean
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean)

  if (rawSentences.length === 0) return [clean]

  const mergedSentences: string[] = []
  for (let i = 0; i < rawSentences.length; i += 1) {
    const current = rawSentences[i]
    const isTiny = current.length < 24 && i + 1 < rawSentences.length
    if (isTiny) {
      const normalized = current.replace(/[.!]+$/, ',')
      rawSentences[i + 1] = `${normalized} ${rawSentences[i + 1]}`
      continue
    }
    mergedSentences.push(current)
  }

  if (mergedSentences.length === 0) return [clean]

  const chunks: string[] = []
  let firstChunk = mergedSentences[0]
  if (firstChunk.length > 180) {
    chunks.push(firstChunk)
  } else {
    chunks.push(firstChunk)
  }

  let buffer = ''
  for (let i = 1; i < mergedSentences.length; i += 1) {
    const nextSentence = mergedSentences[i]
    if (!buffer) {
      buffer = nextSentence
    } else if (buffer.length + 1 + nextSentence.length <= 240) {
      buffer = `${buffer} ${nextSentence}`
    } else {
      chunks.push(buffer)
      buffer = nextSentence
    }
  }
  if (buffer) {
    chunks.push(buffer)
  }

  return chunks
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

function uint8ArrayToBase64(bytes: Uint8Array): string {
  const chunkSize = 0x8000
  let binary = ''
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    const slice = bytes.subarray(offset, offset + chunkSize)
    binary += String.fromCharCode(...slice)
  }
  return btoa(binary)
}

function writeAscii(view: DataView, offset: number, text: string): void {
  for (let i = 0; i < text.length; i += 1) {
    view.setUint8(offset + i, text.charCodeAt(i))
  }
}

function encodeAudioBufferToWav16kBase64(buffer: AudioBuffer): string {
  const sampleRate = 16000
  const channelData = buffer.getChannelData(0)
  const numSamples = channelData.length
  const dataBytes = numSamples * 2
  const wavBytes = new Uint8Array(44 + dataBytes)
  const view = new DataView(wavBytes.buffer)

  writeAscii(view, 0, 'RIFF')
  view.setUint32(4, 36 + dataBytes, true)
  writeAscii(view, 8, 'WAVE')
  writeAscii(view, 12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  writeAscii(view, 36, 'data')
  view.setUint32(40, dataBytes, true)

  for (let i = 0; i < numSamples; i += 1) {
    const clamped = Math.max(-1, Math.min(1, channelData[i]))
    const int16 = clamped < 0 ? Math.round(clamped * 0x8000) : Math.round(clamped * 0x7fff)
    view.setInt16(44 + i * 2, int16, true)
  }

  return uint8ArrayToBase64(wavBytes)
}

export async function blobToWav16kBase64(blob: Blob): Promise<string> {
  const AudioCtx =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioCtx || typeof OfflineAudioContext === 'undefined') {
    throw new Error('Web Audio API (AudioContext/OfflineAudioContext) no está disponible para convertir a WAV 16 kHz.')
  }

  const arrayBuffer = await blob.arrayBuffer()
  const decodeCtx = new AudioCtx()
  try {
    const decoded = await decodeCtx.decodeAudioData(arrayBuffer.slice(0))
    const targetSampleRate = 16000
    const targetLength = Math.max(1, Math.ceil(decoded.duration * targetSampleRate))
    const offline = new OfflineAudioContext(1, targetLength, targetSampleRate)
    const source = offline.createBufferSource()
    source.buffer = decoded
    source.connect(offline.destination)
    source.start(0)
    const rendered = await offline.startRendering()
    return encodeAudioBufferToWav16kBase64(rendered)
  } finally {
    await decodeCtx.close().catch(() => {})
  }
}

export async function transcribeAudio(
  aiSettings: AIModelSettings,
  payload: {
    blob: Blob
    mimeType: string
    glossaryHint?: string
    directory?: string
  }
): Promise<UnifiedSttResult> {
  if (aiSettings.voicePipelineMode === 'local-cpu-unified') {
    const bridge = window.localVoiceBridge
    if (!bridge) {
      throw new Error(
        'Voz Local Offline (window.localVoiceBridge) solo está disponible dentro de la app Electron.'
      )
    }

    const wavBase64 = await blobToWav16kBase64(payload.blob)
    const directory = payload.directory ?? (loadGeneralSettings().modelsStoragePath || undefined)
    const res = await bridge.transcribe({
      wavBase64,
      glossaryHint: payload.glossaryHint,
      directory
    })

    if (!res.ok || !res.transcript) {
      throw new Error(`Whisper Local ERROR (${res.modelId}): ${res.message}`)
    }

    return {
      transcript: res.transcript,
      provider: 'local-whisper',
      modelId: res.modelId,
      latencyMs: res.latencyMs
    }
  }

  const audioBase64 = await blobToBase64(payload.blob)
  return transcribeAudioCloud({
    audioBase64,
    mimeType: payload.mimeType,
    glossaryHint: payload.glossaryHint,
    modelId: aiSettings.activeSttModelId ?? undefined
  })
}

export async function synthesizeSpeech(
  aiSettings: AIModelSettings,
  payload: {
    text: string
    voiceProfile?: AIModelSettings['voiceProfile']
    directory?: string
  }
): Promise<UnifiedTtsResult> {
  const voiceProfile = payload.voiceProfile ?? aiSettings.voiceProfile

  if (aiSettings.voicePipelineMode === 'local-cpu-unified') {
    const bridge = window.localVoiceBridge
    if (!bridge) {
      throw new Error(
        'Voz Local Offline (window.localVoiceBridge) solo está disponible dentro de la app Electron.'
      )
    }

    const directory = payload.directory ?? (loadGeneralSettings().modelsStoragePath || undefined)
    const res = await bridge.synthesize({
      text: payload.text,
      voiceProfile,
      directory
    })

    if (!res.ok || !res.audioBase64) {
      throw new Error(`Piper Local ERROR (${res.modelId}): ${res.message}`)
    }

    return {
      audioBase64: res.audioBase64,
      mimeType: res.mimeType ?? 'audio/wav',
      provider: 'local-piper',
      modelId: res.modelId,
      voiceName: res.voiceName,
      latencyMs: res.latencyMs
    }
  }

  return synthesizeSpeechCloud({
    text: payload.text,
    voiceProfile,
    modelId: aiSettings.activeTtsModelId ?? undefined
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
