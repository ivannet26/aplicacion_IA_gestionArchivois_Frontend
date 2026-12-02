import { useCallback, useEffect, useRef, useState } from 'react'
import {
  buildUpdateCloudAiPayload,
  mergeRemoteCloudSettings
} from '@renderer/services/aiSettingsDefaults'
import { updateCloudAiSettings } from '@renderer/services/aiSettingsService'
import type { AIModelSettings, SettingsCategoryId } from '@renderer/types/aiSettings.types'

interface UseSettingsSyncOptions {
  activeCategory: SettingsCategoryId | null
  canManageModels: boolean
  formState: AIModelSettings
  onUpdateSettings: (next: AIModelSettings) => void
}

export function useSettingsSync({
  activeCategory,
  canManageModels,
  formState,
  onUpdateSettings
}: UseSettingsSyncOptions) {
  const [savedNotice, setSavedNotice] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const noticeTimerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current)
      }
    }
  }, [])

  const showNotice = useCallback((message: string): void => {
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current)
    }
    setSavedNotice(message)
    noticeTimerRef.current = window.setTimeout(() => {
      noticeTimerRef.current = null
      setSavedNotice(null)
    }, 4500)
  }, [])

  function handleSave(e: React.FormEvent): void {
    e.preventDefault()
    onUpdateSettings(formState)

    if (activeCategory === 'modelos' && canManageModels) {
      const snapshot = formState
      setSaving(true)

      void updateCloudAiSettings(buildUpdateCloudAiPayload(snapshot))
        .then((remote) => {
          const synced = mergeRemoteCloudSettings(snapshot, remote)
          onUpdateSettings(synced)
          showNotice('Configuración sincronizada con el servidor.')
        })
        .catch((err: unknown) => {
          showNotice(
            err instanceof Error
              ? err.message
              : 'Guardado localmente (servidor no disponible).'
          )
        })
        .finally(() => {
          setSaving(false)
        })
      return
    }

    showNotice('Cambios guardados.')
  }

  return {
    savedNotice,
    saving,
    showNotice,
    handleSave
  }
}
