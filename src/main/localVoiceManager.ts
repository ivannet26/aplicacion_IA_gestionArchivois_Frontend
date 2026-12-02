import { existsSync, statSync, cpSync, mkdirSync, renameSync } from 'fs'
import { join, dirname}  from 'path'
import {
    resolveDirectory,
    downloadToPartFile,
    extractZipArchive,
    findFileRecursive,
    removeDirectoryQuietly,
    removeFileQuietly
} from './localDownloadUtils'
import { BrowserWindow } from 'electron'





// las voces locales disponibles para el usuario
export type LocalVoiceProfileId = 'capri-es' | 'jarvis-es' | 'clara-es'


// interface que describe el estado de la instalacion de las voces
// locales perro
export interface LocalVoiceInstallStatus {
    directory: string
    hasWhisperBin: boolean
    hasWhisperModel: boolean 
    hasPiperBin: boolean
    installedVoices: LocalVoiceProfileId[]
    ready: boolean
}

// interface que describe el progreso de la instalalcion de las voces locales
export interface LocalVoiceProgressEvent {
    stage: 'whisper-bin' | 'whisper-model' | 'piper-bin' | 'piper-voice'
    progress: number
    downloadedBytes: number
    totalBytes: number
    status: 'downloading' | 'extracting' | 'ready' | 'error' | 'cancelled'
    detail?:string
}

// URLS DE DESCARGA DE LOS BINARIOS Y MODELOS DE VOZ (a dia de hoy 1/12/2026 estan funcionales)
const WHISPER_BIN_URL =
  'https://github.com/ggml-org/whisper.cpp/releases/download/b5907/whisper-blas-bin-x64.zip'
const WHISPER_MODEL_URL =
  'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-small-q5_1.bin'
const PIPER_BIN_URL =
  'https://github.com/rhasspy/piper/releases/download/2023.11.14-2/piper_windows_amd64.zip'

const PIPER_VOICES: Record<LocalVoiceProfileId, {fileName: string,baseUrl: string}> = {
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


// funciones :v 

// privada, devuelve un objeto con :
/*
    whisperDir , whisperExe, WhisperModel, PiperDir, PiperExe, espeakDataDir, PiperVOicesDir
    tambien se recomienda integrar un helper cortito como hasMinFileSize para que chequee que 
    los archivos binarios y modelos no esten corruptos (por ejemplo que tengan un tamaño minimo esperado)   
    */

export interface VoicePaths {
    whisperDir: string
    whisperExe: string
    whisperModel: string
    piperDir: string
    piperExe: string
    espeakDataDir: string
    piperVoicesDir: string
}

function getVoicePaths(modelsDir: string): VoicePaths {
    
    // JOIN: une argumentos de ruta en una sola ruta, y resuelve los separadores de directorio según el sistema operativo
    const whisperDir = join(modelsDir, 'voice', 'whisper')
    const whisperExe = join(whisperDir, 'whisper-cli.exe')
    const whisperModel = join(whisperDir, 'ggml-small-q5_1.bin')
    const piperDir = join(modelsDir,'voice', 'piper')
    const piperExe = join(piperDir, 'piper.exe')
    const espeakDataDir = join(piperDir, 'espeak-ng-data')
    const piperVoicesDir = join(piperDir, 'voices')
    
    return {
        whisperDir,
        whisperExe,
        whisperModel,
        piperDir,
        piperExe,
        espeakDataDir: espeakDataDir,
        piperVoicesDir
    }
}

/**
 2DA FUNCION NO PRIVADA: resuelve la carpeta con const directory , saca las rutas con const paths, y calcula:
 hasWhisperBin, si existe. hasWhisperModel si pesa al menos 50MB, hasPiperBin si existe piperExe y espeakDataDir, installedVoices: Recorre 
 las claves de PIPER_VOICES y guarda las que tengan ambos archivos en paths. piper voices Dir, y ready -> true solo si hasWhisperBin, 
 hasWhisperModel, hasPiperBin y installedVoices.length > 0 , OI WA 
 */

export function scanLocalVoiceStatus(customDir?: unknown): LocalVoiceInstallStatus {
    // resolveDirectory maneja la ruta personalizada del usuario o devuelve la ruta por defecto si no se proporciona ninguna
    const directory = resolveDirectory(customDir)
    // getVoicePaths devuelve un objeto con las rutas de los binarios y modelos de voz :D
    const paths = getVoicePaths(directory)

    // Verifica si los archivos binarios y modelos existen y cumplen con los requisitos de tamaño mínimo
    const hasWhisperBin = existsSync(paths.whisperExe)
    // verifica si el modelo de whisper existe y tiene un tamaño mínimo de 50 MB
    const hasWhisperModel = existsSync(paths.whisperModel) && statSync(paths.whisperModel).size >= 50 * 1024 *1024 
    const hasPiperBin = existsSync(paths.piperExe) && existsSync(paths.espeakDataDir)
    // Recorre las voces disponibles y verifica si los archivos de voz existen en la carpeta de voces de Piper
    // el Object .keys(PIPER_VOICES) devuelve un array con las claves del objeto PIPER_VOICES, que son los IDs de las voces locales
    // se utiliza 'as' porque TypeScript o el object devuelven String[] y necesitamos que sea LocalVoiceProfileId[] para poder filtrar correctamente
    const installedVoices: LocalVoiceProfileId[] = (Object.keys(PIPER_VOICES) as LocalVoiceProfileId[]).filter((voiceId) => {
        const voiceInfo = PIPER_VOICES[voiceId]
        const voiceFilePath = join(paths.piperVoicesDir, voiceInfo.fileName)
        // verificar que exista su archivo .json
        const voiceJsonPath = join(paths.piperVoicesDir,voiceInfo.fileName.replace('.onnx','.onnx.json'))

        return existsSync(voiceFilePath) && statSync(voiceFilePath).size > 10 * 1024 * 1024 && existsSync(voiceJsonPath) // Verifica que el archivo de voz pese al menos 10 MB 
        
    })

    const ready  = hasWhisperBin && hasWhisperModel && hasPiperBin && installedVoices.length > 0

    return {
        directory,
        hasWhisperBin,
        hasWhisperModel,
        hasPiperBin,
        installedVoices,
        ready
    }
}



// wapa traketeraaa
// objetivo: descargar  e instalar automaticamente solo lo que falta (whisper-cli.exe + ddl, .onnx.json )
// reprotando progreso a la UI y permitiendo cancelar

// estado del modulo + el progreso
const activeInstallAboort: AbortController | null = null;
//helper  
function sendVoiceProgress(getMainWindow, payload: LocalVoiceProgressEvent): void {
    const win = getMainWindow()
    if(win && !win.isDestroyed()) {
        win.webContents.send('local-voice:progress',payload)
    }
}
// function cancelar instalacion de voz local
export function cancelLocalVoiceInstall(): {
    ok: boolean; message: string
}
    


