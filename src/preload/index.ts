import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'
import type {
  LocalAiBridgeAPI,
  LocalAiDownloadProgressEvent,
  LocalVoiceBridgeAPI,
  LocalVoiceProgressEvent
} from './index.d'

const api = {}

const windowControls = {
  minimize: (): void => ipcRenderer.send('window:minimize'),
  maximize: (): void => ipcRenderer.send('window:maximize'),
  close: (): void => ipcRenderer.send('window:close')
}

const authBridge = {
  openExternalUrl: (url: string): Promise<boolean> => ipcRenderer.invoke('auth:open-external', url),
  onOAuthCallback: (callback: (url: string) => void): (() => void) => {
    const listener = (_event: Electron.IpcRendererEvent, url: unknown): void => {
      if (typeof url === 'string') {
        callback(url)
      }
    }
    ipcRenderer.on('auth:oauth-callback', listener)
    return () => {
      ipcRenderer.removeListener('auth:oauth-callback', listener)
    }
  }
}

const localAiBridge: LocalAiBridgeAPI = {
  getDefaultDirectory: () => ipcRenderer.invoke('local-ai:get-default-dir'),
  selectDirectory: (initialDir) => ipcRenderer.invoke('local-ai:select-directory', initialDir),
  scanModels: (payload) => ipcRenderer.invoke('local-ai:scan-models', payload),
  downloadModel: (payload) => ipcRenderer.invoke('local-ai:download-model', payload),
  cancelDownload: (modelId) => ipcRenderer.invoke('local-ai:cancel-download', modelId),
  startServer: (payload) => ipcRenderer.invoke('local-ai:start-server', payload),
  stopServer: () => ipcRenderer.invoke('local-ai:stop-server'),
  checkHealth: (baseUrl) => ipcRenderer.invoke('local-ai:check-health', { baseUrl }),
  chatCompletion: (payload) => ipcRenderer.invoke('local-ai:chat-completion', payload),
  onDownloadProgress: (callback) => {
    const listener = (_event: Electron.IpcRendererEvent, payload: unknown): void => {
      if (payload && typeof payload === 'object') {
        callback(payload as LocalAiDownloadProgressEvent)
      }
    }
    ipcRenderer.on('local-ai:download-progress', listener)
    return () => {
      ipcRenderer.removeListener('local-ai:download-progress', listener)
    }
  }
}

const localVoiceBridge: LocalVoiceBridgeAPI = {
  getStatus: (directory) => ipcRenderer.invoke('local-voice:get-status', directory),
  install: (payload) => ipcRenderer.invoke('local-voice:install', payload),
  cancelInstall: () => ipcRenderer.invoke('local-voice:cancel-install'),
  transcribe: (payload) => ipcRenderer.invoke('local-voice:transcribe', payload),
  synthesize: (payload) => ipcRenderer.invoke('local-voice:synthesize', payload),
  warmup: (payload) => ipcRenderer.invoke('local-voice:warmup', payload),
  onInstallProgress: (callback) => {
    const listener = (_event: Electron.IpcRendererEvent, payload: unknown): void => {
      if (payload && typeof payload === 'object') {
        callback(payload as LocalVoiceProgressEvent)
      }
    }
    ipcRenderer.on('local-voice:progress', listener)
    return () => {
      ipcRenderer.removeListener('local-voice:progress', listener)
    }
  }
}

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
    contextBridge.exposeInMainWorld('windowControls', windowControls)
    contextBridge.exposeInMainWorld('authBridge', authBridge)
    contextBridge.exposeInMainWorld('localAiBridge', localAiBridge)
    contextBridge.exposeInMainWorld('localVoiceBridge', localVoiceBridge)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore: Electron API is declared separately
  window.electron = electronAPI
  // @ts-ignore: Custom API is declared separately
  window.api = api
  // @ts-ignore: Window controls API is declared separately
  window.windowControls = windowControls
  // @ts-ignore: Auth bridge API is declared separately
  window.authBridge = authBridge
  // @ts-ignore: Local AI bridge API is declared separately
  window.localAiBridge = localAiBridge
  // @ts-ignore: Local Voice bridge API is declared separately
  window.localVoiceBridge = localVoiceBridge
}
