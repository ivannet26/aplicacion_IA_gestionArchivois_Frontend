import { ElectronAPI } from '@electron-toolkit/preload'

export interface WindowControlsAPI {
  minimize: () => void
  maximize: () => void
  close: () => void
}

export interface AuthBridgeAPI {
  openExternalUrl: (url: string) => Promise<boolean>
  onOAuthCallback: (callback: (url: string) => void) => () => void
}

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

export interface LocalAiBridgeAPI {
  getDefaultDirectory: () => Promise<string>
  selectDirectory: (initialDir?: string) => Promise<string | null>
  scanModels: (payload: {
    directory?: string
    models: { id: string; downloadUrl: string }[]
  }) => Promise<LocalAiScanResult>
  downloadModel: (payload: {
    modelId: string
    downloadUrl: string
    directory?: string
  }) => Promise<LocalAiActionResult>
  cancelDownload: (modelId: string) => Promise<LocalAiActionResult>
  startServer: (payload: {
    modelId: string
    downloadUrl: string
    directory?: string
    quantizeKvCache?: boolean
    contextSize?: number
  }) => Promise<LocalAiActionResult>
  stopServer: () => Promise<LocalAiActionResult>
  checkHealth: (baseUrl?: string) => Promise<LocalAiHealthResult>
  chatCompletion: (payload: {
    baseUrl?: string
    model?: string
    messages: LocalAiChatMessage[]
    temperature?: number
    disableThinking?: boolean
  }) => Promise<LocalAiChatResult>
  onDownloadProgress: (callback: (event: LocalAiDownloadProgressEvent) => void) => () => void
}

declare global {
  interface Window {
    electron: ElectronAPI
    api: unknown
    windowControls: WindowControlsAPI
    authBridge?: AuthBridgeAPI
    localAiBridge?: LocalAiBridgeAPI
  }
}
