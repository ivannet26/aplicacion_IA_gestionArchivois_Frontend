import { BrowserWindow, ipcMain } from 'electron'
import { spawn, type ChildProcess } from 'child_process'
import { cpSync, existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'fs'
import { cpus, tmpdir } from 'os'
import { dirname, join } from 'path'
import {
  downloadToPartFile,
  extractZipArchive,
  findFileRecursive,
  removeDirectoryQuietly,
  removeFileQuietly,
  resolveDirectory
} from './localDownloadUtils'

export type LocalVoiceProfileId = 'capri-es' | 'jarvis-es' | 'clara-es'

export interface LocalVoiceInstallStatus {
  directory: string
  hasWhisperBin: boolean
  hasWhisperModel: boolean
  hasPiperBin: boolean
  installedVoices: LocalVoiceProfileId[]
  ready: boolean
}

export interface LocalVoiceProgressEvent {
  stage: 'whisper-bin' | 'whisper-model' | 'piper-bin' | 'piper-voice'
  progress: number
  downloadedBytes: number
  totalBytes: number
  status: 'downloading' | 'extracting' | 'ready' | 'error' | 'cancelled'
  detail?: string
}

export interface LocalVoiceActionResult {
  ok: boolean
  status?: LocalVoiceInstallStatus
  message: string
}

export interface LocalVoiceTranscribeResult {
  ok: boolean
  transcript?: string
  modelId: string
  latencyMs: number
  message: string
}

export interface LocalVoiceSynthesizeResult {
  ok: boolean
  audioBase64?: string
  mimeType?: string
  modelId: string
  voiceName: string
  latencyMs: number
  message: string
}

interface VoicePaths {
  whisperDir: string
  whisperExe: string
  whisperModel: string
  piperDir: string
  piperExe: string
  espeakDataDir: string
  piperVoicesDir: string
}

const WHISPER_BIN_URL =
  'https://github.com/ggml-org/whisper.cpp/releases/download/b5907/whisper-blas-bin-x64.zip'
const WHISPER_MODEL_URL =
  'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-small-q5_1.bin'
const PIPER_BIN_URL =
  'https://github.com/rhasspy/piper/releases/download/2023.11.14-2/piper_windows_amd64.zip'

const PIPER_VOICES: Record<LocalVoiceProfileId, { fileName: string; baseUrl: string }> = {
  'capri-es': {
    fileName: 'es_MX-claude-high.onnx',
    baseUrl: 'https://huggingface.co/rhasspy/piper-voices/resolve/main/es/es_MX/claude/high'
  },
  'jarvis-es': {
    fileName: 'es_ES-davefx-medium.onnx',
    baseUrl: 'https://huggingface.co/rhasspy/piper-voices/resolve/main/es/es_ES/davefx/medium'
  },
  'clara-es': {
    fileName: 'es_AR-daniela-high.onnx',
    baseUrl: 'https://huggingface.co/rhasspy/piper-voices/resolve/main/es/es_AR/daniela/high'
  }
}

const MIN_ZIP_BYTES = 1 * 1024 * 1024
const MIN_WHISPER_MODEL_BYTES = 50 * 1024 * 1024
const MIN_PIPER_VOICE_BYTES = 10 * 1024 * 1024
const MIN_PIPER_JSON_BYTES = 100
const WHISPER_TIMEOUT_MS = 60_000
const PIPER_TIMEOUT_MS = 30_000

let activeInstallAbort: AbortController | null = null
const activeVoiceProcesses = new Set<ChildProcess>()

function isValidVoiceProfile(value: unknown): value is LocalVoiceProfileId {
  return value === 'capri-es' || value === 'jarvis-es' || value === 'clara-es'
}

// Construye todas las rutas de carpeta y ejecutables bajo <modelsDir>/voice/.
function getVoicePaths(modelsDir: string): VoicePaths {
  const whisperDir = join(modelsDir, 'voice', 'whisper')
  const whisperExe = join(whisperDir, 'whisper-cli.exe')
  const whisperModel = join(whisperDir, 'ggml-small-q5_1.bin')
  const piperDir = join(modelsDir, 'voice', 'piper')
  const piperExe = join(piperDir, 'piper.exe')
  const espeakDataDir = join(piperDir, 'espeak-ng-data')
  const piperVoicesDir = join(piperDir, 'voices')

  return {
    whisperDir,
    whisperExe,
    whisperModel,
    piperDir,
    piperExe,
    espeakDataDir,
    piperVoicesDir
  }
}

// Verifica existencia y tamaño mínimo sin lanzar excepciones de sistema de archivos.
function hasMinFileSize(filePath: string, minBytes: number): boolean {
  try {
    return existsSync(filePath) && statSync(filePath).size >= minBytes
  } catch {
    return false
  }
}

// Inspecciona en disco si Whisper, Piper y los perfiles de voz locales están completos.
export function scanLocalVoiceStatus(customDir?: unknown): LocalVoiceInstallStatus {
  const directory = resolveDirectory(customDir)
  const paths = getVoicePaths(directory)

  const hasWhisperBin = existsSync(paths.whisperExe)
  const hasWhisperModel = hasMinFileSize(paths.whisperModel, MIN_WHISPER_MODEL_BYTES)
  const hasPiperBin = existsSync(paths.piperExe) && existsSync(paths.espeakDataDir)

  const installedVoices = (Object.keys(PIPER_VOICES) as LocalVoiceProfileId[]).filter((voiceId) => {
    const voiceInfo = PIPER_VOICES[voiceId]
    const voiceFilePath = join(paths.piperVoicesDir, voiceInfo.fileName)
    const voiceJsonPath = join(paths.piperVoicesDir, `${voiceInfo.fileName}.json`)
    return (
      hasMinFileSize(voiceFilePath, MIN_PIPER_VOICE_BYTES) &&
      hasMinFileSize(voiceJsonPath, MIN_PIPER_JSON_BYTES)
    )
  })

  const ready = hasWhisperBin && hasWhisperModel && hasPiperBin && installedVoices.length > 0

  return {
    directory,
    hasWhisperBin,
    hasWhisperModel,
    hasPiperBin,
    installedVoices,
    ready
  }
}

function sendVoiceProgress(
  getMainWindow: () => BrowserWindow | null,
  payload: LocalVoiceProgressEvent
): void {
  const win = getMainWindow()
  if (win && !win.isDestroyed()) {
    win.webContents.send('local-voice:progress', payload)
  }
}

// Cancela la descarga e instalación de voz local actualmente en progreso.
export function cancelLocalVoiceInstall(): LocalVoiceActionResult {
  if (!activeInstallAbort) {
    return {
      ok: false,
      message: 'No hay ninguna instalación de voz local en curso.'
    }
  }
  activeInstallAbort.abort()
  activeInstallAbort = null
  return {
    ok: true,
    message: 'Instalación de voz local cancelada por el usuario.'
  }
}

// Descarga un archivo hacia un temporal .part y solo lo renombra si supera el peso mínimo esperado.
async function downloadAtomicFile(
  url: string,
  destPath: string,
  minBytes: number,
  signal: AbortSignal,
  onProgress: (progress: number, downloadedBytes: number, totalBytes: number) => void
): Promise<void> {
  mkdirSync(dirname(destPath), { recursive: true })
  const partPath = `${destPath}.part`

  try {
    const { downloadedBytes } = await downloadToPartFile(url, partPath, signal, onProgress)
    if (downloadedBytes < minBytes) {
      throw new Error(
        `Descarga incompleta desde ${new URL(url).hostname}: recibidos ${downloadedBytes} bytes, mínimo esperado ${minBytes} bytes.`
      )
    }
    removeFileQuietly(destPath)
    renameSync(partPath, destPath)
  } catch (error) {
    removeFileQuietly(partPath)
    throw error
  }
}

// Descarga un paquete .zip, lo extrae en un temporal, ubica el .exe y copia toda su carpeta con DLLs y datos.
async function installZipPackage(
  url: string,
  targetDir: string,
  expectedExeName: string,
  signal: AbortSignal,
  onProgress: (progress: number, downloadedBytes: number, totalBytes: number) => void,
  onExtracting: () => void
): Promise<void> {
  mkdirSync(targetDir, { recursive: true })
  const stamp = Date.now()
  const zipPartPath = join(targetDir, `.pkg-${stamp}.zip.part`)
  const tempDir = join(targetDir, `.extract-${stamp}`)

  try {
    const { downloadedBytes } = await downloadToPartFile(url, zipPartPath, signal, onProgress)
    if (downloadedBytes < MIN_ZIP_BYTES) {
      throw new Error(
        `Paquete ZIP incompleto desde ${new URL(url).hostname} (${downloadedBytes} bytes).`
      )
    }

    onExtracting()
    await extractZipArchive(zipPartPath, tempDir)

    const foundExe = findFileRecursive(tempDir, expectedExeName)
    if (!foundExe) {
      throw new Error(
        `El archivo comprimido descargado desde ${new URL(url).hostname} no contiene ${expectedExeName}.`
      )
    }

    cpSync(dirname(foundExe), targetDir, { recursive: true, force: true })
  } finally {
    removeFileQuietly(zipPartPath)
    removeDirectoryQuietly(tempDir)
  }
}

// Instala de forma idempotente solo las piezas faltantes del kit Whisper + Piper + voz solicitada.
export async function installLocalVoiceAssets(
  getMainWindow: () => BrowserWindow | null,
  options?: { directory?: string; voiceProfile?: LocalVoiceProfileId }
): Promise<LocalVoiceActionResult> {
  if (process.platform !== 'win32') {
    return {
      ok: false,
      message: 'La instalación automática de voz local offline solo está disponible en Windows x64.'
    }
  }

  if (activeInstallAbort) {
    return {
      ok: false,
      message: 'Ya existe una instalación de voz local en curso.'
    }
  }

  const voiceProfile: LocalVoiceProfileId = isValidVoiceProfile(options?.voiceProfile)
    ? options.voiceProfile
    : 'capri-es'
  const current = scanLocalVoiceStatus(options?.directory)
  const paths = getVoicePaths(current.directory)

  const controller = new AbortController()
  activeInstallAbort = controller
  let lastStage: LocalVoiceProgressEvent['stage'] = 'whisper-bin'

  try {
    if (!current.hasWhisperBin) {
      lastStage = 'whisper-bin'
      sendVoiceProgress(getMainWindow, {
        stage: 'whisper-bin',
        progress: 1,
        downloadedBytes: 0,
        totalBytes: 0,
        status: 'downloading',
        detail: 'Descargando motor Whisper.cpp (OpenBLAS Windows x64)...'
      })
      await installZipPackage(
        WHISPER_BIN_URL,
        paths.whisperDir,
        'whisper-cli.exe',
        controller.signal,
        (progress, downloadedBytes, totalBytes) => {
          sendVoiceProgress(getMainWindow, {
            stage: 'whisper-bin',
            progress,
            downloadedBytes,
            totalBytes,
            status: 'downloading',
            detail: 'Descargando motor Whisper.cpp...'
          })
        },
        () => {
          sendVoiceProgress(getMainWindow, {
            stage: 'whisper-bin',
            progress: 99,
            downloadedBytes: 0,
            totalBytes: 0,
            status: 'extracting',
            detail: 'Extrayendo whisper-cli.exe y librerías DLL...'
          })
        }
      )
    }

    if (!current.hasWhisperModel) {
      lastStage = 'whisper-model'
      sendVoiceProgress(getMainWindow, {
        stage: 'whisper-model',
        progress: 1,
        downloadedBytes: 0,
        totalBytes: 0,
        status: 'downloading',
        detail: 'Descargando modelo neuronal ggml-small-q5_1 (~190 MB)...'
      })
      await downloadAtomicFile(
        WHISPER_MODEL_URL,
        paths.whisperModel,
        MIN_WHISPER_MODEL_BYTES,
        controller.signal,
        (progress, downloadedBytes, totalBytes) => {
          sendVoiceProgress(getMainWindow, {
            stage: 'whisper-model',
            progress,
            downloadedBytes,
            totalBytes,
            status: 'downloading',
            detail: 'Descargando modelo Whisper Small q5_1...'
          })
        }
      )
    }

    if (!current.hasPiperBin) {
      lastStage = 'piper-bin'
      sendVoiceProgress(getMainWindow, {
        stage: 'piper-bin',
        progress: 1,
        downloadedBytes: 0,
        totalBytes: 0,
        status: 'downloading',
        detail: 'Descargando motor Piper TTS (Windows amd64)...'
      })
      await installZipPackage(
        PIPER_BIN_URL,
        paths.piperDir,
        'piper.exe',
        controller.signal,
        (progress, downloadedBytes, totalBytes) => {
          sendVoiceProgress(getMainWindow, {
            stage: 'piper-bin',
            progress,
            downloadedBytes,
            totalBytes,
            status: 'downloading',
            detail: 'Descargando motor Piper TTS...'
          })
        },
        () => {
          sendVoiceProgress(getMainWindow, {
            stage: 'piper-bin',
            progress: 99,
            downloadedBytes: 0,
            totalBytes: 0,
            status: 'extracting',
            detail: 'Extrayendo piper.exe y diccionarios espeak-ng-data...'
          })
        }
      )
    }

    if (!current.installedVoices.includes(voiceProfile)) {
      lastStage = 'piper-voice'
      const voiceMeta = PIPER_VOICES[voiceProfile]
      const onnxUrl = `${voiceMeta.baseUrl}/${voiceMeta.fileName}`
      const jsonUrl = `${onnxUrl}.json`
      const onnxDest = join(paths.piperVoicesDir, voiceMeta.fileName)
      const jsonDest = join(paths.piperVoicesDir, `${voiceMeta.fileName}.json`)

      sendVoiceProgress(getMainWindow, {
        stage: 'piper-voice',
        progress: 1,
        downloadedBytes: 0,
        totalBytes: 0,
        status: 'downloading',
        detail: `Descargando voz ${voiceProfile} (${voiceMeta.fileName})...`
      })

      await downloadAtomicFile(
        onnxUrl,
        onnxDest,
        MIN_PIPER_VOICE_BYTES,
        controller.signal,
        (progress, downloadedBytes, totalBytes) => {
          sendVoiceProgress(getMainWindow, {
            stage: 'piper-voice',
            progress,
            downloadedBytes,
            totalBytes,
            status: 'downloading',
            detail: `Descargando red acústica ${voiceMeta.fileName}...`
          })
        }
      )

      await downloadAtomicFile(
        jsonUrl,
        jsonDest,
        MIN_PIPER_JSON_BYTES,
        controller.signal,
        (progress, downloadedBytes, totalBytes) => {
          sendVoiceProgress(getMainWindow, {
            stage: 'piper-voice',
            progress: Math.max(95, progress),
            downloadedBytes,
            totalBytes,
            status: 'downloading',
            detail: `Descargando configuración fonética ${voiceMeta.fileName}.json...`
          })
        }
      )
    }

    const updatedStatus = scanLocalVoiceStatus(current.directory)
    sendVoiceProgress(getMainWindow, {
      stage: 'piper-voice',
      progress: 100,
      downloadedBytes: 0,
      totalBytes: 0,
      status: 'ready',
      detail: 'Kit de voz local Whisper + Piper listo para uso offline.'
    })

    return {
      ok: updatedStatus.ready,
      status: updatedStatus,
      message: updatedStatus.ready
        ? `Kit de voz local listo (voz '${voiceProfile}' instalada en ${updatedStatus.directory}).`
        : 'La descarga finalizó pero faltan componentes requeridos en disco.'
    }
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error)
    const cancelled = controller.signal.aborted
    sendVoiceProgress(getMainWindow, {
      stage: lastStage,
      progress: 0,
      downloadedBytes: 0,
      totalBytes: 0,
      status: cancelled ? 'cancelled' : 'error',
      detail: cancelled ? 'Instalación cancelada por el usuario.' : detail
    })
    return {
      ok: false,
      status: scanLocalVoiceStatus(current.directory),
      message: cancelled
        ? 'Instalación de voz local cancelada.'
        : `Error instalando voz local en etapa '${lastStage}': ${detail}`
    }
  } finally {
    if (activeInstallAbort === controller) {
      activeInstallAbort = null
    }
  }
}

// Ejecuta un binario nativo sin shell (seguro con espacios en rutas) con control de tiempo límite.
async function runSubprocess(
  exePath: string,
  args: string[],
  options: { cwd: string; stdinText?: string; timeoutMs: number }
): Promise<{ exitCode: number | null; stdout: string; stderr: string }> {
  return new Promise((resolveRun, rejectRun) => {
    const child = spawn(exePath, args, {
      cwd: options.cwd,
      windowsHide: true,
      shell: false,
      stdio: ['pipe', 'pipe', 'pipe']
    })

    activeVoiceProcesses.add(child)
    let stdout = ''
    let stderr = ''
    let settled = false

    const finishError = (err: Error): void => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      activeVoiceProcesses.delete(child)
      rejectRun(err)
    }

    const timer = setTimeout(() => {
      try {
        child.kill()
      } catch {
        // Ignora errores si el proceso ya finalizó antes del kill.
      }
      finishError(
        new Error(
          `Timeout (${options.timeoutMs}ms) ejecutando ${exePath}. stderr=${stderr.trim() || 'vacío'}`
        )
      )
    }, options.timeoutMs)

    child.stdout?.setEncoding('utf8')
    child.stderr?.setEncoding('utf8')
    child.stdout?.on('data', (chunk: string) => {
      stdout += chunk
    })
    child.stderr?.on('data', (chunk: string) => {
      stderr += chunk
    })

    child.on('error', (err) => {
      finishError(
        new Error(`No se pudo iniciar subproceso ${exePath}: ${err.name}: ${err.message}`)
      )
    })

    child.on('close', (exitCode) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      activeVoiceProcesses.delete(child)
      resolveRun({ exitCode, stdout, stderr })
    })

    if (options.stdinText !== undefined && child.stdin) {
      child.stdin.write(options.stdinText, 'utf8')
      child.stdin.end()
    } else {
      child.stdin?.end()
    }
  })
}

// Transcribe audio WAV 16 kHz Mono usando whisper-cli.exe e inyecta el glosario corporativo mediante --prompt.
export async function transcribeWithWhisper(payload: {
  wavBase64: string
  glossaryHint?: string
  directory?: string
}): Promise<LocalVoiceTranscribeResult> {
  const startedAt = Date.now()
  const modelId = 'whisper-small-q5_1'
  const status = scanLocalVoiceStatus(payload?.directory)
  const paths = getVoicePaths(status.directory)

  if (!status.hasWhisperBin || !status.hasWhisperModel) {
    return {
      ok: false,
      modelId,
      latencyMs: 0,
      message: `Whisper local incompleto en '${paths.whisperDir}' (binario=${status.hasWhisperBin}, modelo=${status.hasWhisperModel}). Instala el kit offline primero.`
    }
  }

  const rawBase64 = (payload.wavBase64 || '').split(',').pop()?.trim() ?? ''
  if (!rawBase64) {
    return {
      ok: false,
      modelId,
      latencyMs: 0,
      message: 'El buffer WAV Base64 enviado a Whisper local está vacío.'
    }
  }

  const tmpWavPath = join(
    tmpdir(),
    `gm-whisper-${Date.now()}-${Math.random().toString(36).slice(2)}.wav`
  )

  try {
    const wavBytes = Buffer.from(rawBase64, 'base64')
    if (wavBytes.byteLength < 64) {
      return {
        ok: false,
        modelId,
        latencyMs: 0,
        message: `Audio WAV demasiado corto (${wavBytes.byteLength} bytes) para procesar en Whisper.`
      }
    }

    writeFileSync(tmpWavPath, wavBytes)

    const optimalThreads = String(Math.min(8, Math.max(4, Math.floor(cpus().length * 0.75))))
    const args = [
      '-m',
      paths.whisperModel,
      '-f',
      tmpWavPath,
      '-l',
      'es',
      '-t',
      optimalThreads,
      '-nt',
      '-np'
    ]
    if (payload.glossaryHint && payload.glossaryHint.trim().length > 0) {
      args.push('--prompt', payload.glossaryHint.trim())
    }

    const result = await runSubprocess(paths.whisperExe, args, {
      cwd: paths.whisperDir,
      timeoutMs: WHISPER_TIMEOUT_MS
    })
    const latencyMs = Math.round(Date.now() - startedAt)

    if (result.exitCode !== 0) {
      return {
        ok: false,
        modelId,
        latencyMs,
        message: `whisper-cli.exe salió con código ${String(result.exitCode)}: ${result.stderr.trim() || result.stdout.trim() || 'sin detalle en stderr'}`
      }
    }

    const transcript = result.stdout
      .replace(/\[[^\]]*\]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()

    if (!transcript) {
      return {
        ok: false,
        modelId,
        latencyMs,
        message: 'Whisper local finalizó (exitCode=0) pero no detectó palabras claras en el audio.'
      }
    }

    return {
      ok: true,
      transcript,
      modelId,
      latencyMs,
      message: 'OK'
    }
  } catch (error) {
    return {
      ok: false,
      modelId,
      latencyMs: Math.round(Date.now() - startedAt),
      message: error instanceof Error ? `${error.name}: ${error.message}` : String(error)
    }
  } finally {
    removeFileQuietly(tmpWavPath)
  }
}

interface PiperDaemon {
  key: string
  child: ChildProcess
  queue: Promise<void>
  lineWaiters: Array<{ resolve: (line: string) => void; reject: (err: Error) => void }>
  stdoutBuffer: string
  stderrTail: string
  closed: boolean
}

let activePiperDaemon: PiperDaemon | null = null

// Agrega silencio al inicio y final de un WAV PCM16 para evitar recortes al iniciar la reproducción.
function padPcm16WavBuffer(wavBuffer: Buffer, leadMs = 120, tailMs = 80): Buffer {
  if (
    wavBuffer.length < 44 ||
    wavBuffer.toString('ascii', 0, 4) !== 'RIFF' ||
    wavBuffer.toString('ascii', 8, 12) !== 'WAVE'
  ) {
    return wavBuffer
  }

  let audioFormat = 0
  let numChannels = 0
  let sampleRate = 0
  let bitsPerSample = 0
  let dataStart = -1
  let dataSize = 0

  let offset = 12
  while (offset + 8 <= wavBuffer.length) {
    const chunkId = wavBuffer.toString('ascii', offset, offset + 4)
    const chunkSize = wavBuffer.readUInt32LE(offset + 4)
    const payloadStart = offset + 8

    if (chunkId === 'fmt ' && chunkSize >= 16 && payloadStart + 16 <= wavBuffer.length) {
      audioFormat = wavBuffer.readUInt16LE(payloadStart)
      numChannels = wavBuffer.readUInt16LE(payloadStart + 2)
      sampleRate = wavBuffer.readUInt32LE(payloadStart + 4)
      bitsPerSample = wavBuffer.readUInt16LE(payloadStart + 14)
    } else if (chunkId === 'data' && payloadStart <= wavBuffer.length) {
      dataStart = payloadStart
      dataSize = Math.min(chunkSize, wavBuffer.length - payloadStart)
    }

    const paddedStep = 8 + chunkSize + (chunkSize % 2)
    if (paddedStep <= 8) break
    offset += paddedStep
  }

  if (
    audioFormat !== 1 ||
    bitsPerSample !== 16 ||
    numChannels < 1 ||
    sampleRate < 8000 ||
    dataStart < 0 ||
    dataSize <= 0
  ) {
    return wavBuffer
  }

  const bytesPerSampleFrame = numChannels * 2
  const leadBytes = Math.round((sampleRate * leadMs) / 1000) * bytesPerSampleFrame
  const tailBytes = Math.round((sampleRate * tailMs) / 1000) * bytesPerSampleFrame
  const totalDataSize = leadBytes + dataSize + tailBytes

  const out = Buffer.alloc(44 + totalDataSize)
  out.write('RIFF', 0, 'ascii')
  out.writeUInt32LE(36 + totalDataSize, 4)
  out.write('WAVE', 8, 'ascii')
  out.write('fmt ', 12, 'ascii')
  out.writeUInt32LE(16, 16)
  out.writeUInt16LE(1, 20)
  out.writeUInt16LE(numChannels, 22)
  out.writeUInt32LE(sampleRate, 24)
  out.writeUInt32LE(sampleRate * bytesPerSampleFrame, 28)
  out.writeUInt16LE(bytesPerSampleFrame, 32)
  out.writeUInt16LE(16, 34)
  out.write('data', 36, 'ascii')
  out.writeUInt32LE(totalDataSize, 40)
  wavBuffer.copy(out, 44 + leadBytes, dataStart, dataStart + dataSize)

  return out
}

// Normaliza texto para Piper: quita signos iniciales conflictivos y une saludos breves a la frase siguiente.
function normalizeTextForPiper(rawText: string): string {
  return (rawText || '')
    .replace(/\s+/g, ' ')
    .replace(/[¡¿]/g, '')
    .replace(
      /^((?:hola|buenos días|buenas tardes|buenas noches|sí|claro|listo|perfecto|bueno|bien))[.!]\s+/i,
      '$1, '
    )
    .trim()
}

function closePiperDaemon(): void {
  const daemon = activePiperDaemon
  if (!daemon) return
  activePiperDaemon = null
  daemon.closed = true

  while (daemon.lineWaiters.length > 0) {
    const waiter = daemon.lineWaiters.shift()
    waiter?.reject(new Error('Proceso persistente de Piper TTS cerrado.'))
  }

  try {
    daemon.child.stdin?.end()
    daemon.child.kill()
  } catch {
    // El proceso pudo haber finalizado previamente.
  }
  activeVoiceProcesses.delete(daemon.child)
}

function ensurePiperDaemon(
  paths: VoicePaths,
  voiceOnnxPath: string,
  voiceJsonPath: string
): PiperDaemon {
  const key = `${paths.piperExe}|${voiceOnnxPath}|${voiceJsonPath}`
  if (activePiperDaemon && !activePiperDaemon.closed && activePiperDaemon.key === key) {
    return activePiperDaemon
  }

  closePiperDaemon()

  const args = [
    '--model',
    voiceOnnxPath,
    '--config',
    voiceJsonPath,
    '--espeak_data',
    paths.espeakDataDir,
    '--sentence_silence',
    '0.22',
    '--length_scale',
    '1.0',
    '--json-input',
    '-q'
  ]

  const child = spawn(paths.piperExe, args, {
    cwd: paths.piperDir,
    windowsHide: true,
    shell: false,
    stdio: ['pipe', 'pipe', 'pipe']
  })

  activeVoiceProcesses.add(child)

  const daemon: PiperDaemon = {
    key,
    child,
    queue: Promise.resolve(),
    lineWaiters: [],
    stdoutBuffer: '',
    stderrTail: '',
    closed: false
  }

  child.stdout?.setEncoding('utf8')
  child.stderr?.setEncoding('utf8')

  child.stdout?.on('data', (chunk: string) => {
    daemon.stdoutBuffer += chunk
    let newlineIndex = daemon.stdoutBuffer.indexOf('\n')
    while (newlineIndex !== -1) {
      const line = daemon.stdoutBuffer.slice(0, newlineIndex).replace(/\r$/, '').trim()
      daemon.stdoutBuffer = daemon.stdoutBuffer.slice(newlineIndex + 1)
      if (line.length > 0) {
        const waiter = daemon.lineWaiters.shift()
        waiter?.resolve(line)
      }
      newlineIndex = daemon.stdoutBuffer.indexOf('\n')
    }
  })

  child.stderr?.on('data', (chunk: string) => {
    daemon.stderrTail = (daemon.stderrTail + chunk).slice(-800)
  })

  const handleTerminate = (reason: string): void => {
    daemon.closed = true
    activeVoiceProcesses.delete(child)
    if (activePiperDaemon === daemon) {
      activePiperDaemon = null
    }
    while (daemon.lineWaiters.length > 0) {
      const waiter = daemon.lineWaiters.shift()
      waiter?.reject(new Error(`${reason} stderr=${daemon.stderrTail.trim() || 'vacío'}`))
    }
  }

  child.on('error', (err) => {
    handleTerminate(`No se pudo iniciar daemon Piper (${err.name}: ${err.message}).`)
  })

  child.on('close', (exitCode) => {
    handleTerminate(`piper.exe daemon terminó inesperadamente (exitCode=${String(exitCode)}).`)
  })

  activePiperDaemon = daemon
  return daemon
}

async function synthesizeWithWarmPiper(
  daemon: PiperDaemon,
  text: string,
  outWavPath: string,
  timeoutMs: number
): Promise<string> {
  let releaseQueue!: () => void
  const prevQueue = daemon.queue
  daemon.queue = new Promise<void>((resolveQueue) => {
    releaseQueue = resolveQueue
  })

  await prevQueue

  try {
    if (daemon.closed || !daemon.child.stdin || daemon.child.stdin.destroyed) {
      throw new Error(
        `Daemon Piper cerrado antes de sintetizar. stderr=${daemon.stderrTail.trim() || 'vacío'}`
      )
    }

    return await new Promise<string>((resolveLine, rejectLine) => {
      const waiter = {
        resolve: (line: string) => {
          clearTimeout(timer)
          resolveLine(line)
        },
        reject: (err: Error) => {
          clearTimeout(timer)
          rejectLine(err)
        }
      }

      const timer = setTimeout(() => {
        const idx = daemon.lineWaiters.indexOf(waiter)
        if (idx !== -1) daemon.lineWaiters.splice(idx, 1)
        closePiperDaemon()
        rejectLine(
          new Error(
            `Timeout (${timeoutMs}ms) esperando audio de Piper daemon. stderr=${daemon.stderrTail.trim() || 'vacío'}`
          )
        )
      }, timeoutMs)

      daemon.lineWaiters.push(waiter)
      const payloadLine = JSON.stringify({ text, output_file: outWavPath }) + '\n'
      daemon.child.stdin?.write(payloadLine, 'utf8')
    })
  } catch (err) {
    closePiperDaemon()
    throw err
  } finally {
    releaseQueue()
  }
}

// Precarga el modelo ONNX de Piper en memoria RAM para eliminar la latencia de arranque frío.
export async function warmupLocalVoice(payload?: {
  voiceProfile?: LocalVoiceProfileId
  directory?: string
}): Promise<LocalVoiceActionResult> {
  const requestedProfile: LocalVoiceProfileId = isValidVoiceProfile(payload?.voiceProfile)
    ? payload.voiceProfile
    : 'capri-es'
  const status = scanLocalVoiceStatus(payload?.directory)
  const paths = getVoicePaths(status.directory)

  const activeProfile = status.installedVoices.includes(requestedProfile)
    ? requestedProfile
    : status.installedVoices[0]

  if (!status.hasPiperBin || !activeProfile) {
    return {
      ok: false,
      status,
      message: 'Piper no instalado todavía; precarga omitida.'
    }
  }

  const voiceInfo = PIPER_VOICES[activeProfile]
  const voiceOnnxPath = join(paths.piperVoicesDir, voiceInfo.fileName)
  const voiceJsonPath = join(paths.piperVoicesDir, `${voiceInfo.fileName}.json`)
  const key = `${paths.piperExe}|${voiceOnnxPath}|${voiceJsonPath}`

  if (activePiperDaemon && !activePiperDaemon.closed && activePiperDaemon.key === key) {
    return {
      ok: true,
      status,
      message: `Piper daemon ya precargado en RAM (${activeProfile}).`
    }
  }

  const tmpWarmupWav = join(
    tmpdir(),
    `gm-piper-warmup-${Date.now()}-${Math.random().toString(36).slice(2)}.wav`
  )
  try {
    const daemon = ensurePiperDaemon(paths, voiceOnnxPath, voiceJsonPath)
    await synthesizeWithWarmPiper(daemon, '.', tmpWarmupWav, PIPER_TIMEOUT_MS)
    return {
      ok: true,
      status,
      message: `Piper daemon precargado en RAM (${activeProfile}).`
    }
  } catch (error) {
    return {
      ok: false,
      status,
      message: error instanceof Error ? `${error.name}: ${error.message}` : String(error)
    }
  } finally {
    removeFileQuietly(tmpWarmupWav)
  }
}

// Sintetiza texto en español a audio WAV usando el daemon persistente de piper.exe y aplica padding de silencio.
export async function synthesizeWithPiper(payload: {
  text: string
  voiceProfile?: LocalVoiceProfileId
  directory?: string
}): Promise<LocalVoiceSynthesizeResult> {
  const startedAt = Date.now()
  const requestedProfile: LocalVoiceProfileId = isValidVoiceProfile(payload?.voiceProfile)
    ? payload.voiceProfile
    : 'capri-es'
  const status = scanLocalVoiceStatus(payload?.directory)
  const paths = getVoicePaths(status.directory)

  const activeProfile = status.installedVoices.includes(requestedProfile)
    ? requestedProfile
    : status.installedVoices[0]

  if (!status.hasPiperBin || !activeProfile) {
    return {
      ok: false,
      modelId: PIPER_VOICES[requestedProfile].fileName,
      voiceName: requestedProfile,
      latencyMs: 0,
      message: `Piper TTS local incompleto en '${paths.piperDir}' (binario+espeak=${status.hasPiperBin}, vocesInstaladas=[${status.installedVoices.join(', ')}]).`
    }
  }

  const voiceInfo = PIPER_VOICES[activeProfile]
  const voiceOnnxPath = join(paths.piperVoicesDir, voiceInfo.fileName)
  const voiceJsonPath = join(paths.piperVoicesDir, `${voiceInfo.fileName}.json`)
  const cleanText = normalizeTextForPiper(payload.text || '')

  if (!cleanText) {
    return {
      ok: false,
      modelId: voiceInfo.fileName,
      voiceName: activeProfile,
      latencyMs: 0,
      message: 'El texto enviado a Piper TTS está vacío.'
    }
  }

  const tmpOutWav = join(
    tmpdir(),
    `gm-piper-${Date.now()}-${Math.random().toString(36).slice(2)}.wav`
  )

  try {
    const daemon = ensurePiperDaemon(paths, voiceOnnxPath, voiceJsonPath)
    await synthesizeWithWarmPiper(daemon, cleanText, tmpOutWav, PIPER_TIMEOUT_MS)
    const latencyMs = Math.round(Date.now() - startedAt)

    if (!existsSync(tmpOutWav)) {
      return {
        ok: false,
        modelId: voiceInfo.fileName,
        voiceName: activeProfile,
        latencyMs,
        message: `piper.exe finalizó pero no generó el archivo WAV en '${tmpOutWav}'.`
      }
    }

    const rawWavBuffer = readFileSync(tmpOutWav)
    if (rawWavBuffer.byteLength < 64) {
      return {
        ok: false,
        modelId: voiceInfo.fileName,
        voiceName: activeProfile,
        latencyMs,
        message: `Archivo WAV generado por Piper inválido (${rawWavBuffer.byteLength} bytes).`
      }
    }

    const paddedWavBuffer = padPcm16WavBuffer(rawWavBuffer, 120, 80)

    return {
      ok: true,
      audioBase64: paddedWavBuffer.toString('base64'),
      mimeType: 'audio/wav',
      modelId: voiceInfo.fileName,
      voiceName: activeProfile,
      latencyMs,
      message: 'OK'
    }
  } catch (error) {
    return {
      ok: false,
      modelId: voiceInfo.fileName,
      voiceName: activeProfile,
      latencyMs: Math.round(Date.now() - startedAt),
      message: error instanceof Error ? `${error.name}: ${error.message}` : String(error)
    }
  } finally {
    removeFileQuietly(tmpOutWav)
  }
}

// Registra los canales IPC de voz local offline en el proceso Main de Electron.
export function registerLocalVoiceHandlers(getMainWindow: () => BrowserWindow | null): void {
  ipcMain.handle('local-voice:get-status', (_event, customDir?: string) => {
    return scanLocalVoiceStatus(customDir)
  })

  ipcMain.handle(
    'local-voice:install',
    async (_event, payload?: { directory?: string; voiceProfile?: LocalVoiceProfileId }) => {
      return installLocalVoiceAssets(getMainWindow, payload)
    }
  )

  ipcMain.handle('local-voice:cancel-install', () => {
    return cancelLocalVoiceInstall()
  })

  ipcMain.handle(
    'local-voice:transcribe',
    async (
      _event,
      payload: { wavBase64: string; glossaryHint?: string; directory?: string }
    ) => {
      return transcribeWithWhisper(payload)
    }
  )

  ipcMain.handle(
    'local-voice:synthesize',
    async (
      _event,
      payload: { text: string; voiceProfile?: LocalVoiceProfileId; directory?: string }
    ) => {
      return synthesizeWithPiper(payload)
    }
  )

  ipcMain.handle(
    'local-voice:warmup',
    async (_event, payload?: { voiceProfile?: LocalVoiceProfileId; directory?: string }) => {
      return warmupLocalVoice(payload)
    }
  )
}

// Aborta descargas pendientes y termina cualquier subproceso Whisper/Piper activo al cerrar la app.
export function stopLocalVoiceProcesses(): void {
  if (activeInstallAbort) {
    activeInstallAbort.abort()
    activeInstallAbort = null
  }
  closePiperDaemon()
  for (const child of activeVoiceProcesses) {
    try {
      child.kill()
    } catch {
      // El subproceso ya pudo haber terminado.
    }
  }
  activeVoiceProcesses.clear()
}
