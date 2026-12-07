import type {
  AIModelSettings,
  AppearanceSettings,
  GeneralClientSettings
} from '@renderer/types/dashboard.types'

export const APPEARANCE_STORAGE_KEY = 'gm_workspace_appearance_v1'
export const GENERAL_STORAGE_KEY = 'gm_workspace_general_v1'
export const AI_SETTINGS_STORAGE_KEY = 'gm_workspace_ai_settings_v1'

export const DEFAULT_APPEARANCE_SETTINGS: AppearanceSettings = {
  theme: 'dark',
  accentColor: 'emerald',
  fontFamily: 'outfit-jakarta',
  atmosphericBlur: true
}

export const DEFAULT_GENERAL_SETTINGS: GeneralClientSettings = {
  autoStartLocalModel: false,
  confirmBeforeToolExec: true,
  modelsStoragePath: ''
}

function readStoredObject<T extends object>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return fallback
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return fallback
    }
    return { ...fallback, ...(parsed as Partial<T>) }
  } catch {
    return fallback
  }
}

function writeStoredObject<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Ignora errores de cuota o acceso restringido a storage en entornos embebidos.
  }
}

export function loadAppearanceSettings(): AppearanceSettings {
  const loaded = readStoredObject(APPEARANCE_STORAGE_KEY, DEFAULT_APPEARANCE_SETTINGS)
  const validTheme = loaded.theme === 'light' || loaded.theme === 'dark' ? loaded.theme : 'dark'
  const validAccent =
    loaded.accentColor === 'emerald' ||
    loaded.accentColor === 'violet' ||
    loaded.accentColor === 'sky'
      ? loaded.accentColor
      : 'emerald'
  const validFont =
    loaded.fontFamily === 'outfit-jakarta' ||
    loaded.fontFamily === 'manrope' ||
    loaded.fontFamily === 'system-compact' ||
    loaded.fontFamily === 'perandory'
      ? loaded.fontFamily
      : 'outfit-jakarta'

  return {
    theme: validTheme,
    accentColor: validAccent,
    fontFamily: validFont,
    atmosphericBlur:
      typeof loaded.atmosphericBlur === 'boolean'
        ? loaded.atmosphericBlur
        : DEFAULT_APPEARANCE_SETTINGS.atmosphericBlur
  }
}

export function saveAppearanceSettings(next: AppearanceSettings): void {
  writeStoredObject(APPEARANCE_STORAGE_KEY, next)
}

export function loadGeneralSettings(): GeneralClientSettings {
  const loaded = readStoredObject(GENERAL_STORAGE_KEY, DEFAULT_GENERAL_SETTINGS)
  return {
    autoStartLocalModel:
      typeof loaded.autoStartLocalModel === 'boolean'
        ? loaded.autoStartLocalModel
        : DEFAULT_GENERAL_SETTINGS.autoStartLocalModel,
    confirmBeforeToolExec:
      typeof loaded.confirmBeforeToolExec === 'boolean'
        ? loaded.confirmBeforeToolExec
        : DEFAULT_GENERAL_SETTINGS.confirmBeforeToolExec,
    modelsStoragePath:
      typeof loaded.modelsStoragePath === 'string' && loaded.modelsStoragePath.trim().length > 0
        ? loaded.modelsStoragePath
        : DEFAULT_GENERAL_SETTINGS.modelsStoragePath
  }
}

export function saveGeneralSettings(next: GeneralClientSettings): void {
  writeStoredObject(GENERAL_STORAGE_KEY, next)
}

export function loadAiSettings(fallback: AIModelSettings): AIModelSettings {
  const loaded = readStoredObject(AI_SETTINGS_STORAGE_KEY, fallback)
  return {
    ...loaded,
    cloudCatalog: Array.isArray(loaded.cloudCatalog) ? loaded.cloudCatalog : fallback.cloudCatalog,
    localCatalog: Array.isArray(loaded.localCatalog) ? loaded.localCatalog : fallback.localCatalog
  }
}

export function saveAiSettings(next: AIModelSettings): void {
  writeStoredObject(AI_SETTINGS_STORAGE_KEY, { ...next, apiKey: '', providerKeys: {} })
}

/** Sincroniza las preferencias visuales con los atributos data-* del nodo raíz para que main.css reaccione en vivo. */
export function applyAppearanceToDocument(appearance: AppearanceSettings): void {
  const root = document.documentElement
  root.dataset.theme = appearance.theme
  root.dataset.accent = appearance.accentColor
  root.dataset.font = appearance.fontFamily
  root.dataset.blur = appearance.atmosphericBlur ? 'on' : 'off'
}
