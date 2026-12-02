import { app } from 'electron'
import { execFile } from 'child_process'
import { createWriteStream, existsSync, mkdirSync, readdirSync, rmSync, unlinkSync } from 'fs'
import { join, resolve } from 'path'

// Funciones internas (privadas de este módulo) 

// Escribe un pedacito (chunk) del archivo al disco sin saturar la memoria RAM:
// si la descarga de internet va más rápido que el disco duro, espera la señal 'drain' antes de seguir.
async function writeChunkWithBackpressure(
  stream: ReturnType<typeof createWriteStream>,
  chunk: Uint8Array
): Promise<void> {
  const canContinue = stream.write(chunk)
  if (canContinue) return
  await new Promise<void>((resolveDrain, rejectDrain) => {
    const onDrain = (): void => {
      cleanup()
      resolveDrain()
    }
    const onError = (err: Error): void => {
      cleanup()
      rejectDrain(err)
    }
    const cleanup = (): void => {
      stream.off('drain', onDrain)
      stream.off('error', onError)
    }
    stream.once('drain', onDrain)
    stream.once('error', onError)
  })
}

// Convierte la ejecución de un programa de consola (como tar.exe o powershell.exe)
// en una Promesa para poder esperarlo con await y ocultar la ventana negra en Windows.
function execFileAsync(command: string, args: string[]): Promise<void> {
  return new Promise((resolveExec, rejectExec) => {
    execFile(command, args, { windowsHide: true }, (error) => {
      if (error) {
        rejectExec(error)
        return
      }
      resolveExec()
    })
  })
}

// Funciones compartidas (exportadas para localAiManager y localVoiceManager) ---

// Devuelve la carpeta por defecto donde la aplicación guarda los modelos en el equipo del usuario
// (por ejemplo AppData/Roaming/.../models) y la crea automáticamente si todavía no existe.
export function getDefaultModelsDirectory(): string {
  const defaultDir = join(app.getPath('userData'), 'models')
  mkdirSync(defaultDir, { recursive: true })
  return defaultDir
}

// Decide qué carpeta usar: si el usuario eligió una ruta válida, la convierte a ruta absoluta;
// si viene vacía o inválida, recurre a la carpeta por defecto.
export function resolveDirectory(inputDir: unknown): string {
  if (typeof inputDir === 'string' && inputDir.trim().length > 0) {
    return resolve(inputDir.trim())
  }
  return getDefaultModelsDirectory()
}

// Borra un archivo temporal (como un .part incompleto) sin lanzar error si no existe
// o si el sistema lo tiene momentáneamente bloqueado.
export function removeFileQuietly(filePath: string): void {
  try {
    if (existsSync(filePath)) unlinkSync(filePath)
  } catch {
    // Ignora errores transitorios al limpiar archivos temporales.
  }
}

// Borra una carpeta temporal completa con todo su contenido sin romper el flujo
// si la carpeta ya no existe o falla la limpieza.
export function removeDirectoryQuietly(dirPath: string): void {
  try {
    if (existsSync(dirPath)) {
      rmSync(dirPath, { recursive: true, force: true })
    }
  } catch {
    // Ignora errores transitorios al limpiar directorios temporales.
  }
}

// Descomprime un archivo .zip en la carpeta de destino: primero intenta con tar.exe (más rápido)
// y, si falla, usa Expand-Archive de PowerShell como respaldo.
export async function extractZipArchive(zipPath: string, destDir: string): Promise<void> {
  mkdirSync(destDir, { recursive: true })
  try {
    await execFileAsync('tar.exe', ['-xf', zipPath, '-C', destDir])
    return
  } catch {
    // Respaldo con Expand-Archive si bsdtar no está disponible en el sistema.
  }

  const escapedZip = zipPath.replace(/'/g, "''")
  const escapedDest = destDir.replace(/'/g, "''")
  await execFileAsync('powershell.exe', [
    '-NoProfile',
    '-NonInteractive',
    '-Command',
    `Expand-Archive -LiteralPath '${escapedZip}' -DestinationPath '${escapedDest}' -Force`
  ])
}

// Recorre una carpeta y todas sus subcarpetas buscando un archivo por su nombre exacto
// (sin importar mayúsculas o minúsculas) y devuelve su ruta completa o null si no aparece.
export function findFileRecursive(rootDir: string, targetFileName: string): string | null {
  const entries = readdirSync(rootDir, { withFileTypes: true })
  for (const entry of entries) {
    const fullPath = join(rootDir, entry.name)
    if (entry.isFile() && entry.name.toLowerCase() === targetFileName.toLowerCase()) {
      return fullPath
    }
    if (entry.isDirectory()) {
      const nested = findFileRecursive(fullPath, targetFileName)
      if (nested) return nested
    }
  }
  return null
}

// Descarga un archivo por HTTPS pedazo a pedazo hacia un archivo temporal .part,
// reportando el porcentaje de avance cada 150 ms y permitiendo cancelar mediante AbortSignal.
export async function downloadToPartFile(
  url: string,
  partPath: string,
  signal: AbortSignal | undefined,
  onProgress: (progress: number, downloadedBytes: number, totalBytes: number) => void
): Promise<{ downloadedBytes: number; totalBytes: number }> {
  let fileStream: ReturnType<typeof createWriteStream> | null = null
  try {
    const response = await fetch(url, { signal })
    if (!response.ok || !response.body) {
      throw new Error(`HTTP ${response.status} al descargar desde ${new URL(url).hostname}.`)
    }

    const totalBytes = Number(response.headers.get('content-length') ?? 0)
    const reader = response.body.getReader()
    fileStream = createWriteStream(partPath)

    let downloadedBytes = 0
    let lastEmitAt = 0

    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      if (!value || value.byteLength === 0) continue

      await writeChunkWithBackpressure(fileStream, value)
      downloadedBytes += value.byteLength

      const now = Date.now()
      if (now - lastEmitAt >= 150) {
        lastEmitAt = now
        const progress =
          totalBytes > 0 ? Math.min(99, Math.round((downloadedBytes / totalBytes) * 100)) : 50
        onProgress(progress, downloadedBytes, totalBytes)
      }
    }

    await new Promise<void>((resolveEnd, rejectEnd) => {
      if (!fileStream) {
        resolveEnd()
        return
      }
      fileStream.end(() => resolveEnd())
      fileStream.once('error', rejectEnd)
    })
    fileStream = null

    return { downloadedBytes, totalBytes: totalBytes || downloadedBytes }
  } catch (error) {
    if (fileStream) {
      fileStream.destroy()
      fileStream = null
    }
    throw error
  }
}
