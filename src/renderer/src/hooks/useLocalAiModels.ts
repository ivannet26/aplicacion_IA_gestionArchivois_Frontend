import { useEffect, useRef, useState } from 'react'
import type { AIModelSettings, LocalModelCatalogItem } from '@renderer/types/aiSettings.types'

interface UseLocalAiModelsOptions {
  formState: AIModelSettings
  setFormState: React.Dispatch<React.SetStateAction<AIModelSettings>>
  modelsStoragePath: string
  onNotify: (message: string) => void
}

export function useLocalAiModels({
  formState,
  setFormState,
  modelsStoragePath,
  onNotify
}: UseLocalAiModelsOptions) {
  const [startingModelId, setStartingModelId] = useState<string | null>(null)
  const [testingLocal, setTestingLocal] = useState(false)
  const [localHealthLabel, setLocalHealthLabel] = useState<string | null>(null)
  const [downloadStageByModel, setDownloadStageByModel] = useState<
    Record<string, 'runtime' | 'model'>
  >({})

  const catalogRef = useRef(formState.localCatalog)

  useEffect(() => {
    catalogRef.current = formState.localCatalog
  }, [formState.localCatalog])

  useEffect(() => {
    const bridge = window.localAiBridge
    if (!bridge) return

    let cancelled = false
    const modelsToScan = catalogRef.current.map((m) => ({
      id: m.id,
      downloadUrl: m.downloadUrl
    }))

    void bridge
      .scanModels({
        directory: modelsStoragePath || undefined,
        models: modelsToScan
      })
      .then((scan) => {
        if (cancelled) return
        setFormState((prev) => {
          const nextCatalog = prev.localCatalog.map((m) => {
            if (m.installStatus === 'downloading') return m
            if (scan.runningModelId === m.id) {
              return { ...m, installStatus: 'running' as const, downloadProgress: 100 }
            }
            if (scan.installedModelIds.includes(m.id)) {
              return { ...m, installStatus: 'ready' as const, downloadProgress: 100 }
            }
            return { ...m, installStatus: 'not_installed' as const, downloadProgress: 0 }
          })

          const activeRunning = nextCatalog.find((m) => m.id === scan.runningModelId)
          return {
            ...prev,
            selectedLocalModelId: activeRunning?.id ?? prev.selectedLocalModelId,
            localModelName: activeRunning?.name ?? prev.localModelName,
            localCatalog: nextCatalog
          }
        })
      })
      .catch(() => {
        // Fuera de Electron o directorio aún no disponible.
      })

    return () => {
      cancelled = true
    }
  }, [modelsStoragePath, setFormState])

  useEffect(() => {
    const bridge = window.localAiBridge
    if (!bridge) return

    return bridge.onDownloadProgress((event) => {
      if (event.status === 'downloading' && event.stage) {
        const nextStage = event.stage
        setDownloadStageByModel((prev) =>
          prev[event.modelId] === nextStage ? prev : { ...prev, [event.modelId]: nextStage }
        )
      } else if (
        event.status === 'ready' ||
        event.status === 'cancelled' ||
        event.status === 'error'
      ) {
        setDownloadStageByModel((prev) => {
          if (!(event.modelId in prev)) return prev
          const next = { ...prev }
          delete next[event.modelId]
          return next
        })
      }

      setFormState((prev) => ({
        ...prev,
        localCatalog: prev.localCatalog.map((m) => {
          if (m.id !== event.modelId) return m
          if (event.status === 'ready') {
            return { ...m, installStatus: 'ready' as const, downloadProgress: 100 }
          }
          if (event.status === 'cancelled' || event.status === 'error') {
            return { ...m, installStatus: 'not_installed' as const, downloadProgress: 0 }
          }
          return {
            ...m,
            installStatus: 'downloading' as const,
            downloadProgress: event.progress
          }
        })
      }))

      if (event.status === 'ready') {
        const modelName =
          catalogRef.current.find((m) => m.id === event.modelId)?.name ?? event.modelId
        onNotify(`${modelName} descargado y listo para ejecutar localmente.`)
      } else if (event.status === 'cancelled') {
        onNotify('Descarga cancelada.')
      } else if (event.status === 'error') {
        onNotify(
          event.error ? `Error al descargar: ${event.error}` : 'Error al descargar el modelo.'
        )
      }
    })
  }, [setFormState, onNotify])

  function updateLocalModel(
    modelId: string,
    updater: (item: LocalModelCatalogItem) => LocalModelCatalogItem
  ): void {
    setFormState((prev) => ({
      ...prev,
      localCatalog: prev.localCatalog.map((m) => (m.id === modelId ? updater(m) : m))
    }))
  }

  function handleInstallLocalModel(model: LocalModelCatalogItem): void {
    const bridge = window.localAiBridge
    if (!bridge) {
      onNotify('Las descargas de modelos locales requieren ejecutar GM Workspace en Electron.')
      return
    }
    if (model.installStatus === 'downloading') return

    setFormState((prev) => ({
      ...prev,
      localCatalog: prev.localCatalog.map((m) =>
        m.id === model.id ? { ...m, installStatus: 'downloading', downloadProgress: 0 } : m
      )
    }))

    void bridge
      .downloadModel({
        modelId: model.id,
        downloadUrl: model.downloadUrl,
        directory: modelsStoragePath || undefined
      })
      .then((res) => {
        if (!res.ok) {
          setFormState((prev) => ({
            ...prev,
            localCatalog: prev.localCatalog.map((m) =>
              m.id === model.id && m.installStatus === 'downloading'
                ? { ...m, installStatus: 'not_installed', downloadProgress: 0 }
                : m
            )
          }))
          if (res.message) onNotify(res.message)
        }
      })
      .catch(() => {
        setFormState((prev) => ({
          ...prev,
          localCatalog: prev.localCatalog.map((m) =>
            m.id === model.id && m.installStatus === 'downloading'
              ? { ...m, installStatus: 'not_installed', downloadProgress: 0 }
              : m
          )
        }))
        onNotify(`Error al descargar ${model.name}.`)
      })
  }

  function handleCancelDownload(modelId: string): void {
    const bridge = window.localAiBridge
    if (!bridge) return

    void bridge
      .cancelDownload(modelId)
      .then((res) => {
        setFormState((prev) => ({
          ...prev,
          localCatalog: prev.localCatalog.map((m) =>
            m.id === modelId ? { ...m, installStatus: 'not_installed', downloadProgress: 0 } : m
          )
        }))
        if (res.message) onNotify(res.message)
      })
      .catch(() => {
        onNotify('No se pudo cancelar la descarga.')
      })
  }

  function handleToggleStartLocalModel(model: LocalModelCatalogItem): void {
    const bridge = window.localAiBridge
    if (!bridge) {
      onNotify('El servidor llama-server solo se controla dentro de Electron.')
      return
    }

    const isRunning = model.installStatus === 'running'
    if (isRunning) {
      void bridge
        .stopServer()
        .then((res) => {
          if (res.ok) {
            setLocalHealthLabel('Detenido')
            setFormState((prev) => ({
              ...prev,
              localCatalog: prev.localCatalog.map((m) =>
                m.id === model.id ? { ...m, installStatus: 'ready' } : m
              )
            }))
          }
          onNotify(res.message)
        })
        .catch(() => {
          onNotify(`No se pudo detener ${model.name}.`)
        })
      return
    }

    if (startingModelId) return
    setStartingModelId(model.id)

    void bridge
      .startServer({
        modelId: model.id,
        downloadUrl: model.downloadUrl,
        directory: modelsStoragePath || undefined,
        quantizeKvCache: formState.quantizeKvCache,
        contextSize: formState.localContextWindow
      })
      .then((res) => {
        if (res.ok) {
          setLocalHealthLabel('Activo · 200 OK')
          setFormState((prev) => ({
            ...prev,
            selectedLocalModelId: model.id,
            localModelName: model.name,
            localCatalog: prev.localCatalog.map((m) => {
              if (m.id === model.id) return { ...m, installStatus: 'running' }
              return m.installStatus === 'running' ? { ...m, installStatus: 'ready' } : m
            })
          }))
        } else {
          setLocalHealthLabel('Error de arranque')
        }
        onNotify(res.message)
      })
      .catch(() => {
        setLocalHealthLabel('Error de arranque')
        onNotify(`No se pudo iniciar ${model.name}.`)
      })
      .finally(() => {
        setStartingModelId(null)
      })
  }

  function handleTestLocalConnection(): void {
    const bridge = window.localAiBridge
    if (!bridge) {
      onNotify('La verificación del runtime local requiere ejecutar GM Workspace en Electron.')
      return
    }
    if (testingLocal) return

    setTestingLocal(true)
    void bridge
      .checkHealth(formState.localBaseUrl)
      .then((res) => {
        setLocalHealthLabel(res.ok ? `Saludable · ${res.latencyMs} ms` : 'Sin respuesta')
        onNotify(res.message)
      })
      .catch(() => {
        setLocalHealthLabel('Sin respuesta')
        onNotify(`No se pudo verificar el runtime local en ${formState.localBaseUrl}.`)
      })
      .finally(() => {
        setTestingLocal(false)
      })
  }

  return {
    startingModelId,
    testingLocal,
    localHealthLabel,
    downloadStageByModel,
    updateLocalModel,
    handleInstallLocalModel,
    handleCancelDownload,
    handleToggleStartLocalModel,
    handleTestLocalConnection
  }
}
