import { app, shell, BrowserWindow, ipcMain } from 'electron'
import { join, resolve } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/favicon.ico?asset'
import { registerLocalAiHandlers, stopLocalAiProcesses } from './localAiManager'
import { registerLocalVoiceHandlers, stopLocalVoiceProcesses } from './localVoiceManager'

const PROTOCOL_SCHEME = 'gm-ingenieros'

let mainWindow: BrowserWindow | null = null
let pendingDeepLinkUrl: string | null = null

function extractDeepLinkFromArgv(argv: string[]): string | null {
  const prefix = `${PROTOCOL_SCHEME}://`
  const match = argv.find((arg) => arg.startsWith(prefix))
  return match ?? null
}

function dispatchDeepLink(url: string): void {
  if (!url.startsWith(`${PROTOCOL_SCHEME}://`)) return
  if (mainWindow && !mainWindow.isDestroyed()) {
    if (mainWindow.isMinimized()) mainWindow.restore()
    mainWindow.focus()
    mainWindow.webContents.send('auth:oauth-callback', url)
  } else {
    pendingDeepLinkUrl = url
  }
}

function registerCustomProtocol(): void {
  if (process.defaultApp && process.argv.length >= 2) {
    app.setAsDefaultProtocolClient(PROTOCOL_SCHEME, process.execPath, [resolve(process.argv[1])])
  } else {
    app.setAsDefaultProtocolClient(PROTOCOL_SCHEME)
  }
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1536,
    height: 1024,
    minWidth: 900,
    minHeight: 600,
    show: false,
    frame: false,
    autoHideMenuBar: true,
    icon,
    backgroundColor: '#22292B',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow?.show()
    if (pendingDeepLinkUrl) {
      const urlToSend = pendingDeepLinkUrl
      pendingDeepLinkUrl = null
      dispatchDeepLink(urlToSend)
    }
  })

  mainWindow.on('closed', () => {
    mainWindow = null
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    if (details.url.startsWith('https://')) {
      shell.openExternal(details.url)
    }
    return { action: 'deny' }
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

ipcMain.on('window:minimize', (event) => {
  BrowserWindow.fromWebContents(event.sender)?.minimize()
})

ipcMain.on('window:maximize', (event) => {
  const win = BrowserWindow.fromWebContents(event.sender)
  if (!win) return

  if (win.isMaximized()) {
    win.unmaximize()
  } else {
    win.maximize()
  }
})

ipcMain.on('window:close', (event) => {
  BrowserWindow.fromWebContents(event.sender)?.close()
})

ipcMain.handle('auth:open-external', async (_event, url: unknown) => {
  if (typeof url !== 'string') return false
  try {
    const parsed = new URL(url)
    if (parsed.protocol !== 'https:') return false
    await shell.openExternal(parsed.toString())
    return true
  } catch {
    return false
  }
})

const gotSingleInstanceLock = app.requestSingleInstanceLock()

if (!gotSingleInstanceLock) {
  app.quit()
} else {
  const initialDeepLink = extractDeepLinkFromArgv(process.argv)
  if (initialDeepLink) {
    pendingDeepLinkUrl = initialDeepLink
  }

  app.on('second-instance', (_event, commandLine) => {
    const deepLink = extractDeepLinkFromArgv(commandLine)
    if (deepLink) {
      dispatchDeepLink(deepLink)
    } else if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore()
      mainWindow.focus()
    }
  })

  app.on('open-url', (event, url) => {
    event.preventDefault()
    dispatchDeepLink(url)
  })

  app.whenReady().then(() => {
    electronApp.setAppUserModelId('com.gmingenieros.desktop')
    registerCustomProtocol()
    registerLocalAiHandlers(() => mainWindow)
    registerLocalVoiceHandlers(() => mainWindow)

    app.on('browser-window-created', (_, window) => {
      optimizer.watchWindowShortcuts(window)
    })

    createWindow()

    app.on('activate', function () {
      if (BrowserWindow.getAllWindows().length === 0) createWindow()
    })
  })
}

app.on('before-quit', () => {
  stopLocalAiProcesses()
  stopLocalVoiceProcesses()
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
