import { BrowserWindow, dialog, ipcMain } from 'electron'
import { spawn, type ChildProcess } from 'child_process'
import { copyFileSync, existsSync, mkdirSync, readdirSync, renameSync, statSync } from 'fs'
import { basename, dirname, join } from 'path'
import {
  downloadToPartFile,
  extractZipArchive,
  findFileRecursive,
  getDefaultModelsDirectory,
  removeDirectoryQuietly,
  removeFileQuietly,
  resolveDirectory
} from './localDownloadUtils'

export interface LocalAiDownloadProgressEvent {
  modelId: string
  progress: number
  downloadedBytes: number
  totalBytes: number
  status: 'downloading' | 'ready' | 'error' | 'cancelled'
  stage?: 'runtime' | 'model'
  error?: string
}

export interface LocalAiScanResult {
  directory: string
  runningModelId: string | null
  installedModelIds: string[]
  hasLlamaServerBinary: boolean
}

export interface LocalAiActionResult {
  ok: boolean
  simulated?: boolean
  message: string
}

export interface LocalAiHealthResult {
  ok: boolean
  statusCode: number | null
  latencyMs: number
  status: string
  message: string
}

export interface LocalAiChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export interface LocalAiChatResult {
  ok: boolean
  reply?: string
  latencyMs: number
  model?: string
  message: string
}

interface ScanModelSpec {
  id: string
  downloadUrl: string
}

const DEFAULT_LOCAL_BASE_URL = 'http://127.0.0.1:8080/v1'
const LOCAL_STARTUP_POLL_INTERVAL_MS = 400
const LOCAL_STARTUP_TIMEOUT_MS = 35000
const LLAMA_RUNTIME_WIN_X64_URL =
  'https://github.com/ggml-org/llama.cpp/releases/download/b12686/llama-b12686-bin-win-vulkan-x64.zip'
const MIN_RUNTIME_ARCHIVE_BYTES = 5 * 1024 * 1024
const MIN_MODEL_FILE_BYTES = 10 * 1024 * 1024

const activeDownloads = new Map<string, AbortController>()
let llamaProcess: ChildProcess | null = null
let runningModelId: string | null = null

function normalizeBaseUrl(rawUrl: unknown): string {
  if (typeof rawUrl !== 'string' || rawUrl.trim().length === 0) {
    return DEFAULT_LOCAL_BASE_URL
  }
  const cleaned = rawUrl.trim().replace(/\/+$/, '')
  try {
    const parsed = new URL(cleaned)
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return cleaned
    }
  } catch {
    // Fallback al endpoint local estándar si la URL configurada es inválida.
  }
  return DEFAULT_LOCAL_BASE_URL
}

function resolveHealthUrl(baseUrl: string): string {
  const withoutV1 = baseUrl.replace(/\/v1$/i, '')
  return `${withoutV1}/health`
}

function stripThinkingBlocks(text: string): string {
  return text.replace(/<think>[\s\S]*?<\/think>/gi, '').trim()
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolveSleep) => setTimeout(resolveSleep, ms))
}

async function pollLocalServerHealth(
  healthUrl: string,
  child: ChildProcess,
  getSpawnError: () => string | null,
  timeoutMs = LOCAL_STARTUP_TIMEOUT_MS
): Promise<{ ready: boolean; exitedEarly: boolean }> {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    if (child.exitCode !== null || getSpawnError() !== null) {
      return { ready: false, exitedEarly: true }
    }
    try {
      const response = await fetch(healthUrl, { signal: AbortSignal.timeout(1500) })
      if (response.ok) {
        return { ready: true, exitedEarly: false }
      }
    } catch {
      // El puerto aún está inicializando; reintentamos en el siguiente intervalo.
    }
    await sleep(LOCAL_STARTUP_POLL_INTERVAL_MS)
  }
  return { ready: false, exitedEarly: false }
}

function resolveFileNameFromUrl(rawUrl: string, fallbackId: string): string {
  try {
    const parsed = new URL(rawUrl)
    const candidate = basename(parsed.pathname).replace(/[^a-zA-Z0-9._-]/g, '_')
    if (candidate && candidate.toLowerCase().endsWith('.gguf')) {
      return candidate
    }
  } catch {
    // Si la URL no se puede parsear, se usa el identificador como nombre seguro.
  }
  const safeId = fallbackId.replace(/[^a-zA-Z0-9._-]/g, '_') || 'model'
  return safeId.toLowerCase().endsWith('.gguf') ? safeId : `${safeId}.gguf`
}

function findLlamaServerBinary(modelsDir: string): string | null {
  const exeName = process.platform === 'win32' ? 'llama-server.exe' : 'llama-server'
  const candidates = [
    join(modelsDir, 'bin', exeName),
    join(process.resourcesPath, 'bin', exeName)
  ]
  return candidates.find((candidate) => existsSync(candidate)) ?? null
}

function sendDownloadProgress(
  getMainWindow: () => BrowserWindow | null,
  payload: LocalAiDownloadProgressEvent
): void {
  const win = getMainWindow()
  if (win && !win.isDestroyed()) {
    win.webContents.send('local-ai:download-progress', payload)
  }
}

function terminateServerProcess(): void {
  if (llamaProcess) {
    try {
      llamaProcess.kill()
    } catch {
      // El proceso pudo haber finalizado previamente.
    }
    llamaProcess = null
  }
  runningModelId = null
}

async function ensureLlamaServerInstalled(
  modelsDir: string,
  modelIdForProgress: string,
  getMainWindow: () => BrowserWindow | null,
  signal?: AbortSignal
): Promise<{ ok: boolean; binaryPath?: string; message: string }> {
  const existing = findLlamaServerBinary(modelsDir)
  if (existing) {
    return { ok: true, binaryPath: existing, message: 'OK' }
  }

  if (process.platform !== 'win32') {
    return {
      ok: false,
      message: 'La instalación automática del motor local solo está disponible en Windows x64.'
    }
  }

  const binDir = join(modelsDir, 'bin')
  mkdirSync(binDir, { recursive: true })
  const zipPartPath = join(binDir, `.llama-runtime-${Date.now()}.zip.part`)
  const extractTempDir = join(binDir, `.extract-${Date.now()}`)

  try {
    sendDownloadProgress(getMainWindow, {
      modelId: modelIdForProgress,
      progress: 1,
      downloadedBytes: 0,
      totalBytes: 0,
      status: 'downloading',
      stage: 'runtime'
    })

    const { downloadedBytes } = await downloadToPartFile(
      LLAMA_RUNTIME_WIN_X64_URL,
      zipPartPath,
      signal,
      (progress, downloaded, total) => {
        sendDownloadProgress(getMainWindow, {
          modelId: modelIdForProgress,
          progress,
          downloadedBytes: downloaded,
          totalBytes: total,
          status: 'downloading',
          stage: 'runtime'
        })
      }
    )

    if (downloadedBytes < MIN_RUNTIME_ARCHIVE_BYTES) {
      throw new Error('El paquete del motor local descargado está incompleto.')
    }

    await extractZipArchive(zipPartPath, extractTempDir)

    const extractedExe = findFileRecursive(extractTempDir, 'llama-server.exe')
    if (!extractedExe) {
      throw new Error('No se encontró llama-server.exe dentro del paquete oficial descargado.')
    }

    const sourceDir = dirname(extractedExe)
    for (const entry of readdirSync(sourceDir, { withFileTypes: true })) {
      if (!entry.isFile()) continue
      const lower = entry.name.toLowerCase()
      if (lower === 'llama-server.exe' || lower.endsWith('.dll')) {
        copyFileSync(join(sourceDir, entry.name), join(binDir, entry.name))
      }
    }

    const installedPath = findLlamaServerBinary(modelsDir)
    if (!installedPath) {
      throw new Error('No se pudo finalizar la instalación de llama-server.exe.')
    }

    return { ok: true, binaryPath: installedPath, message: 'Motor local instalado correctamente.' }
  } finally {
    removeFileQuietly(zipPartPath)
    removeDirectoryQuietly(extractTempDir)
  }
}

async function streamModelDownload(
  modelId: string,
  downloadUrl: string,
  modelsDir: string,
  getMainWindow: () => BrowserWindow | null
): Promise<LocalAiActionResult> {
  let parsedUrl: URL
  try {
    parsedUrl = new URL(downloadUrl)
  } catch {
    return { ok: false, message: 'La URL de descarga no es válida.' }
  }

  if (parsedUrl.protocol !== 'https:') {
    return { ok: false, message: 'Solo se permiten descargas mediante HTTPS.' }
  }

  if (activeDownloads.has(modelId)) {
    return { ok: false, message: 'El modelo ya se está descargando.' }
  }

  mkdirSync(modelsDir, { recursive: true })
  const fileName = resolveFileNameFromUrl(downloadUrl, modelId)
  const finalPath = join(modelsDir, fileName)
  const partPath = `${finalPath}.part`

  const controller = new AbortController()
  activeDownloads.set(modelId, controller)

  try {
    const runtimeCheck = await ensureLlamaServerInstalled(
      modelsDir,
      modelId,
      getMainWindow,
      controller.signal
    )
    if (!runtimeCheck.ok) {
      throw new Error(runtimeCheck.message)
    }

    sendDownloadProgress(getMainWindow, {
      modelId,
      progress: 1,
      downloadedBytes: 0,
      totalBytes: 0,
      status: 'downloading',
      stage: 'model'
    })

    const { downloadedBytes, totalBytes } = await downloadToPartFile(
      parsedUrl.toString(),
      partPath,
      controller.signal,
      (progress, downloaded, total) => {
        sendDownloadProgress(getMainWindow, {
          modelId,
          progress,
          downloadedBytes: downloaded,
          totalBytes: total,
          status: 'downloading',
          stage: 'model'
        })
      }
    )

    if (downloadedBytes < MIN_MODEL_FILE_BYTES) {
      throw new Error('El archivo .gguf descargado parece incompleto o inválido.')
    }

    removeFileQuietly(finalPath)
    renameSync(partPath, finalPath)

    sendDownloadProgress(getMainWindow, {
      modelId,
      progress: 100,
      downloadedBytes,
      totalBytes,
      status: 'ready',
      stage: 'model'
    })

    return { ok: true, message: `Modelo guardado en ${finalPath}.` }
  } catch (error) {
    removeFileQuietly(partPath)

    const isCancelled = controller.signal.aborted
    const message = isCancelled
      ? 'Descarga cancelada.'
      : error instanceof Error
        ? error.message
        : 'Error al descargar el modelo.'

    sendDownloadProgress(getMainWindow, {
      modelId,
      progress: 0,
      downloadedBytes: 0,
      totalBytes: 0,
      status: isCancelled ? 'cancelled' : 'error',
      error: isCancelled ? undefined : message
    })

    return { ok: false, message }
  } finally {
    activeDownloads.delete(modelId)
  }
}

export function stopLocalAiProcesses(): void {
  for (const controller of activeDownloads.values()) {
    controller.abort()
  }
  activeDownloads.clear()
  terminateServerProcess()
}

export function registerLocalAiHandlers(getMainWindow: () => BrowserWindow | null): void {
  ipcMain.handle('local-ai:get-default-dir', () => {
    return getDefaultModelsDirectory()
  })

  ipcMain.handle('local-ai:select-directory', async (_event, initialDir: unknown) => {
    const defaultPath = resolveDirectory(initialDir)
    const win = getMainWindow()
    const options: Electron.OpenDialogOptions = {
      title: 'Seleccionar directorio para modelos .gguf',
      defaultPath,
      properties: ['openDirectory', 'createDirectory']
    }
    const result = win
      ? await dialog.showOpenDialog(win, options)
      : await dialog.showOpenDialog(options)

    if (result.canceled || result.filePaths.length === 0) return null
    return result.filePaths[0]
  })

  ipcMain.handle(
    'local-ai:scan-models',
    (_event, payload: { directory?: unknown; models?: ScanModelSpec[] }) => {
      const directory = resolveDirectory(payload?.directory)
      const models = Array.isArray(payload?.models) ? payload.models : []

      const installedModelIds = models
        .filter((item) => {
          if (!item || typeof item.id !== 'string' || typeof item.downloadUrl !== 'string') {
            return false
          }
          const fullPath = join(directory, resolveFileNameFromUrl(item.downloadUrl, item.id))
          if (!existsSync(fullPath)) return false
          try {
            return statSync(fullPath).size > 0
          } catch {
            return false
          }
        })
        .map((item) => item.id)

      return {
        directory,
        runningModelId,
        installedModelIds,
        hasLlamaServerBinary: findLlamaServerBinary(directory) !== null
      } satisfies LocalAiScanResult
    }
  )

  ipcMain.handle(
    'local-ai:download-model',
    async (_event, payload: { modelId?: unknown; downloadUrl?: unknown; directory?: unknown }) => {
      if (typeof payload?.modelId !== 'string' || typeof payload?.downloadUrl !== 'string') {
        return { ok: false, message: 'Parámetros de descarga inválidos.' } satisfies LocalAiActionResult
      }
      const directory = resolveDirectory(payload.directory)
      return streamModelDownload(payload.modelId, payload.downloadUrl, directory, getMainWindow)
    }
  )

  ipcMain.handle('local-ai:cancel-download', (_event, modelId: unknown) => {
    if (typeof modelId !== 'string') {
      return { ok: false, message: 'Identificador inválido.' } satisfies LocalAiActionResult
    }
    const controller = activeDownloads.get(modelId)
    if (!controller) {
      return { ok: false, message: 'No hay descarga activa para cancelar.' } satisfies LocalAiActionResult
    }
    controller.abort()
    return { ok: true, message: 'Cancelando descarga...' } satisfies LocalAiActionResult
  })

  ipcMain.handle(
    'local-ai:start-server',
    async (
      _event,
      payload: {
        modelId?: unknown
        downloadUrl?: unknown
        directory?: unknown
        quantizeKvCache?: unknown
        contextSize?: unknown
      }
    ): Promise<LocalAiActionResult> => {
      if (typeof payload?.modelId !== 'string' || typeof payload?.downloadUrl !== 'string') {
        return { ok: false, message: 'Parámetros inválidos para iniciar el servidor.' }
      }

      const directory = resolveDirectory(payload.directory)
      const fileName = resolveFileNameFromUrl(payload.downloadUrl, payload.modelId)
      const modelPath = join(directory, fileName)

      terminateServerProcess()

      if (!existsSync(modelPath)) {
        return {
          ok: false,
          simulated: false,
          message: `El modelo ${fileName} aún no está descargado.`
        }
      }

      let binaryPath = findLlamaServerBinary(directory)
      if (!binaryPath) {
        try {
          const runtimeResult = await ensureLlamaServerInstalled(
            directory,
            payload.modelId,
            getMainWindow
          )
          binaryPath = runtimeResult.binaryPath ?? null
          if (!runtimeResult.ok || !binaryPath) {
            return {
              ok: false,
              simulated: false,
              message: runtimeResult.message
            }
          }
        } catch (error) {
          return {
            ok: false,
            simulated: false,
            message:
              error instanceof Error
                ? error.message
                : 'No se pudo instalar automáticamente el motor local.'
          }
        }
      }

      const contextSize =
        typeof payload.contextSize === 'number' && payload.contextSize >= 1024
          ? payload.contextSize
          : 8192

      const args = [
        '-m',
        modelPath,
        '--host',
        '127.0.0.1',
        '--port',
        '8080',
        '-ngl',
        '99',
        '-c',
        String(contextSize)
      ]

      if (payload.quantizeKvCache !== false) {
        args.push('-ctk', 'q8_0', '-ctv', 'q8_0')
      }

      const stderrLines: string[] = []
      let spawnErrorMessage: string | null = null

      const child = spawn(binaryPath, args, {
        stdio: ['ignore', 'ignore', 'pipe'],
        windowsHide: true
      })

      child.stderr?.on('data', (chunk: Buffer) => {
        const lines = chunk
          .toString('utf8')
          .split(/\r?\n/)
          .map((line) => line.trim())
          .filter(Boolean)
        for (const line of lines) {
          stderrLines.push(line)
          if (stderrLines.length > 25) stderrLines.shift()
        }
      })

      llamaProcess = child
      runningModelId = payload.modelId

      child.on('exit', () => {
        if (llamaProcess === child) {
          llamaProcess = null
          runningModelId = null
        }
      })

      child.on('error', (err) => {
        spawnErrorMessage = err.message
        if (llamaProcess === child) {
          llamaProcess = null
          runningModelId = null
        }
      })

      const probe = await pollLocalServerHealth(
        resolveHealthUrl(DEFAULT_LOCAL_BASE_URL),
        child,
        () => spawnErrorMessage
      )

      if (!probe.ready) {
        terminateServerProcess()
        const tailError = spawnErrorMessage ?? stderrLines[stderrLines.length - 1]
        const detail = tailError ? ` (${tailError.slice(0, 140)})` : ''
        return {
          ok: false,
          simulated: false,
          message: probe.exitedEarly
            ? `llama-server se detuvo al cargar ${fileName}${detail}.`
            : `Tiempo de espera agotado esperando /health de llama-server para ${fileName}${detail}.`
        }
      }

      return {
        ok: true,
        simulated: false,
        message: `llama-server activo con ${fileName} en 127.0.0.1:8080.`
      }
    }
  )

  ipcMain.handle('local-ai:stop-server', (): LocalAiActionResult => {
    terminateServerProcess()
    return { ok: true, message: 'Servidor local detenido.' }
  })

  ipcMain.handle(
    'local-ai:check-health',
    async (_event, payload?: { baseUrl?: unknown }): Promise<LocalAiHealthResult> => {
      const baseUrl = normalizeBaseUrl(payload?.baseUrl)
      const healthUrl = resolveHealthUrl(baseUrl)
      const startedAt = performance.now()

      try {
        const response = await fetch(healthUrl, { signal: AbortSignal.timeout(4000) })
        const latencyMs = Math.round((performance.now() - startedAt) * 10) / 10
        let statusText = response.ok ? 'ok' : `http_${response.status}`
        try {
          const data = (await response.json()) as { status?: unknown }
          if (typeof data?.status === 'string' && data.status.trim()) {
            statusText = data.status
          }
        } catch {
          // Algunos builds devuelven cuerpo vacío en 200 OK.
        }

        if (!response.ok) {
          return {
            ok: false,
            statusCode: response.status,
            latencyMs,
            status: statusText,
            message: `El runtime local respondió HTTP ${response.status} en ${healthUrl}.`
          }
        }

        return {
          ok: true,
          statusCode: response.status,
          latencyMs,
          status: statusText,
          message: `Runtime local saludable (${statusText}) en ${baseUrl} · ${latencyMs} ms.`
        }
      } catch (error) {
        const latencyMs = Math.round((performance.now() - startedAt) * 10) / 10
        const reason =
          error instanceof Error && error.name === 'TimeoutError'
            ? 'Tiempo de espera agotado'
            : 'No hay un servidor llama-server escuchando en esa dirección'
        return {
          ok: false,
          statusCode: null,
          latencyMs,
          status: 'unreachable',
          message: `${reason} (${healthUrl}).`
        }
      }
    }
  )

  ipcMain.handle(
    'local-ai:chat-completion',
    async (
      _event,
      payload?: {
        baseUrl?: unknown
        model?: unknown
        messages?: unknown
        temperature?: unknown
        disableThinking?: unknown
      }
    ): Promise<LocalAiChatResult> => {
      const baseUrl = normalizeBaseUrl(payload?.baseUrl)
      const messages = Array.isArray(payload?.messages)
        ? payload.messages.filter(
            (m): m is LocalAiChatMessage =>
              Boolean(m) &&
              typeof m === 'object' &&
              'role' in m &&
              'content' in m &&
              typeof (m as LocalAiChatMessage).content === 'string'
          )
        : []

      if (messages.length === 0) {
        return {
          ok: false,
          latencyMs: 0,
          message: 'Debes enviar al menos un mensaje para el modelo local.'
        }
      }

      const modelName =
        typeof payload?.model === 'string' && payload.model.trim().length > 0
          ? payload.model.trim()
          : runningModelId ?? 'local-model'
      const temperature =
        typeof payload?.temperature === 'number' &&
        Number.isFinite(payload.temperature) &&
        payload.temperature >= 0 &&
        payload.temperature <= 2
          ? payload.temperature
          : 0.3

      const disableThinking = payload?.disableThinking !== false
      const timeoutMs = disableThinking ? 60000 : 120000
      const requestBody: Record<string, unknown> = {
        model: modelName,
        messages,
        temperature,
        max_tokens: 1024,
        stream: false
      }
      if (disableThinking) {
        requestBody.chat_template_kwargs = { enable_thinking: false }
        requestBody.reasoning_budget = 0
      }

      const startedAt = performance.now()
      try {
        const response = await fetch(`${baseUrl}/chat/completions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(requestBody),
          signal: AbortSignal.timeout(timeoutMs)
        })
        const latencyMs = Math.round((performance.now() - startedAt) * 10) / 10

        if (!response.ok) {
          return {
            ok: false,
            latencyMs,
            model: modelName,
            message: `llama-server respondió HTTP ${response.status}. Verifica que un modelo esté iniciado.`
          }
        }

        const data = (await response.json()) as {
          model?: unknown
          choices?: { message?: { content?: unknown } }[]
        }
        const rawContent = data.choices?.[0]?.message?.content
        if (typeof rawContent !== 'string' || !rawContent.trim()) {
          return {
            ok: false,
            latencyMs,
            model: modelName,
            message: 'El modelo local devolvió una respuesta vacía.'
          }
        }

        const reply = disableThinking
          ? stripThinkingBlocks(rawContent)
          : rawContent.trim()

        return {
          ok: true,
          reply: reply || rawContent.trim(),
          latencyMs,
          model: typeof data.model === 'string' ? data.model : modelName,
          message: 'OK'
        }
      } catch (error) {
        const latencyMs = Math.round((performance.now() - startedAt) * 10) / 10
        const timeoutSeconds = Math.round(timeoutMs / 1000)
        const message =
          error instanceof Error && error.name === 'TimeoutError'
            ? `El modelo local tardó más de ${timeoutSeconds}s en responder.`
            : `No se pudo conectar con llama-server en ${baseUrl}. Inicia un modelo local primero.`
        return { ok: false, latencyMs, model: modelName, message }
      }
    }
  )
}
