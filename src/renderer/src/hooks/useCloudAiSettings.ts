import { useState } from 'react'
import { CLOUD_PROVIDERS, MODEL_CAPABILITIES } from '@renderer/services/aiSettingsDefaults'
import {
  discoverProviderModels,
  testCloudProxyConnection
} from '@renderer/services/aiSettingsService'
import type {
  AIModelSettings,
  CloudAiProvider,
  CloudModelCatalogItem,
  DiscoveredCloudModelItem,
  DiscoverSessionEntry,
  ModelCapability,
  ProviderBadgeMeta
} from '@renderer/types/aiSettings.types'

interface UseCloudAiSettingsOptions {
  isLight: boolean
  formState: AIModelSettings
  setFormState: React.Dispatch<React.SetStateAction<AIModelSettings>>
  effectiveAdminView: boolean
  onNotify: (message: string) => void
}

export function useCloudAiSettings({
  isLight,
  formState,
  setFormState,
  effectiveAdminView,
  onNotify
}: UseCloudAiSettingsOptions) {
  const [showApiKey, setShowApiKey] = useState(false)
  const [testingProxy, setTestingProxy] = useState(false)
  const [inspectedProvider, setInspectedProvider] = useState<CloudAiProvider>(formState.apiProvider)
  const [activeCapability, setActiveCapability] = useState<ModelCapability>('llm')
  const [discovering, setDiscovering] = useState(false)
  const [discoveredByProvider, setDiscoveredByProvider] = useState<
    Partial<Record<CloudAiProvider, DiscoverSessionEntry>>
  >({})
  const [showManualInput, setShowManualInput] = useState(false)
  const [manualModelId, setManualModelId] = useState('')

  const visibleCatalogBase = effectiveAdminView
    ? formState.cloudCatalog
    : formState.cloudCatalog.filter((item) => item.enabledForUsers)

  const catalogForCapability = visibleCatalogBase.filter(
    (item) => (item.capability ?? 'llm') === activeCapability
  )

  const currentProviderKey =
    formState.providerKeys?.[inspectedProvider] ??
    (inspectedProvider === formState.apiProvider ? formState.apiKey : '')

  const inspectedDiscovery = discoveredByProvider[inspectedProvider]
  const discoveredForCapability = (inspectedDiscovery?.models ?? []).filter(
    (item) => item.capability === activeCapability
  )

  const activeProviderLabel =
    CLOUD_PROVIDERS.find((p) => p.id === inspectedProvider)?.label ?? inspectedProvider
  const activeCapabilityLabel =
    MODEL_CAPABILITIES.find((c) => c.id === activeCapability)?.label ?? activeCapability

  const hasSavedMask = currentProviderKey.includes('•')
  const hasNewDraftKey = currentProviderKey.trim().length > 0 && !hasSavedMask

  function getProviderStatusMeta(provider: CloudAiProvider): ProviderBadgeMeta {
    const toneStyles = {
      verified: {
        dot: 'bg-emerald-500',
        cls: isLight
          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
          : 'border-emerald-400/25 bg-emerald-500/10 text-emerald-300'
      },
      warning: {
        dot: 'bg-amber-400',
        cls: isLight
          ? 'border-amber-200 bg-amber-50 text-amber-800'
          : 'border-amber-400/25 bg-amber-500/10 text-amber-300'
      },
      error: {
        dot: 'bg-rose-500',
        cls: isLight
          ? 'border-rose-200 bg-rose-50 text-rose-700'
          : 'border-rose-400/25 bg-rose-500/10 text-rose-300'
      },
      neutral: {
        dot: isLight ? 'bg-slate-400' : 'bg-white/25',
        cls: isLight
          ? 'border-slate-200 bg-slate-100 text-slate-600'
          : 'border-white/[0.09] bg-white/[0.04] text-slate-400'
      }
    }

    const rawInput = (
      formState.providerKeys?.[provider] ??
      (provider === formState.apiProvider ? formState.apiKey : '')
    ).trim()
    const sessionEntry = discoveredByProvider[provider]
    const hasDraftKey = rawInput.length > 0 && !rawInput.includes('•')
    const saved = formState.providerStatuses?.[provider]

    const makeBadge = (label: string, tone: keyof typeof toneStyles): ProviderBadgeMeta => ({
      label,
      dotClass: toneStyles[tone].dot,
      badgeClass: toneStyles[tone].cls
    })

    if (sessionEntry && sessionEntry.inspectedKey === rawInput) {
      if (sessionEntry.verificationStatus === 'valid') return makeBadge('Verificada', 'verified')
      if (sessionEntry.verificationStatus === 'quota_exceeded') {
        return makeBadge('Sin cuota', 'warning')
      }
      if (sessionEntry.verificationStatus === 'invalid') return makeBadge('Inválida', 'error')
    }

    if (hasDraftKey) return makeBadge('Por verificar', 'warning')

    if (saved?.hasApiKey) {
      if (saved.verificationStatus === 'valid') return makeBadge('Verificada', 'verified')
      if (saved.verificationStatus === 'quota_exceeded') return makeBadge('Sin cuota', 'warning')
      if (saved.verificationStatus === 'invalid') return makeBadge('Inválida', 'error')
      return makeBadge('Guardada', 'neutral')
    }

    return makeBadge('Sin clave', 'neutral')
  }

  function isModelActiveInCapability(item: CloudModelCatalogItem): boolean {
    const capability = item.capability ?? 'llm'
    if (capability === 'llm') {
      return formState.apiProvider === item.provider && formState.apiModel === item.modelId
    }
    if (capability === 'live') return formState.activeLiveModelId === item.modelId
    if (capability === 'stt') return formState.activeSttModelId === item.modelId
    return formState.activeTtsModelId === item.modelId
  }

  function handleProviderKeyChange(value: string): void {
    setFormState((prev) => ({
      ...prev,
      apiKey: prev.apiProvider === inspectedProvider ? value : prev.apiKey,
      providerKeys: {
        ...prev.providerKeys,
        [inspectedProvider]: value
      }
    }))
  }

  function handleSelectProvider(provider: CloudAiProvider): void {
    setInspectedProvider(provider)
    setShowManualInput(false)
  }

  function handleTestProxy(): void {
    if (testingProxy) return
    setTestingProxy(true)
    void testCloudProxyConnection(formState.apiEndpoint)
      .then((res) => {
        if (res.verificationStatus) {
          setFormState((prev) => ({
            ...prev,
            providerStatuses: {
              ...prev.providerStatuses,
              [res.provider]: {
                providerKey: res.provider,
                displayName:
                  prev.providerStatuses?.[res.provider]?.displayName ??
                  CLOUD_PROVIDERS.find((p) => p.id === res.provider)?.label ??
                  res.provider,
                hasApiKey: res.hasApiKey,
                apiKeyMasked: prev.providerStatuses?.[res.provider]?.apiKeyMasked ?? null,
                verificationStatus: res.verificationStatus!,
                lastVerifiedAt: new Date().toISOString()
              }
            }
          }))
        }
        onNotify(`${res.message} (${res.latencyMs} ms)`)
      })
      .catch((err: unknown) => {
        onNotify(
          err instanceof Error
            ? err.message
            : 'No se pudo verificar el proxy corporativo en FastAPI.'
        )
      })
      .finally(() => {
        setTestingProxy(false)
      })
  }

  function handleDiscoverModels(): void {
    if (!effectiveAdminView || discovering) return
    const providerToInspect = inspectedProvider
    const keySnapshot = currentProviderKey.trim()
    const isUsingSavedKey = !keySnapshot || keySnapshot.includes('•')

    setDiscovering(true)
    void discoverProviderModels(providerToInspect, keySnapshot)
      .then((res) => {
        setDiscoveredByProvider((prev) => ({
          ...prev,
          [providerToInspect]: {
            models: res.models,
            verificationStatus: res.verificationStatus,
            inspectedKey: keySnapshot
          }
        }))

        if (isUsingSavedKey) {
          setFormState((prev) => ({
            ...prev,
            providerStatuses: {
              ...prev.providerStatuses,
              [providerToInspect]: {
                providerKey: providerToInspect,
                displayName:
                  prev.providerStatuses?.[providerToInspect]?.displayName ??
                  CLOUD_PROVIDERS.find((p) => p.id === providerToInspect)?.label ??
                  providerToInspect,
                hasApiKey: prev.providerStatuses?.[providerToInspect]?.hasApiKey ?? true,
                apiKeyMasked: prev.providerStatuses?.[providerToInspect]?.apiKeyMasked ?? null,
                verificationStatus: res.verificationStatus,
                lastVerifiedAt: new Date().toISOString()
              }
            }
          }))
        }

        if (
          res.models.length > 0 &&
          !res.models.some((m) => m.capability === activeCapability)
        ) {
          setActiveCapability(res.models[0].capability)
        }

        const providerLabel =
          CLOUD_PROVIDERS.find((p) => p.id === providerToInspect)?.label ?? providerToInspect
        if (res.verificationStatus === 'invalid') {
          onNotify(`${providerLabel}: API Key rechazada por el proveedor.`)
        } else if (res.verificationStatus === 'quota_exceeded') {
          onNotify(`${providerLabel}: cuota agotada temporalmente en el proveedor.`)
        } else {
          onNotify(
            `${providerLabel}: ${res.models.length} modelos detectados. Pulsa Guardar para persistir.`
          )
        }
      })
      .catch((err: unknown) => {
        const reason =
          err instanceof Error
            ? err.message
            : 'No se pudo consultar el catálogo de modelos en FastAPI.'
        onNotify(reason)
      })
      .finally(() => {
        setDiscovering(false)
      })
  }

  function handleActivateCloudModel(item: CloudModelCatalogItem): void {
    const capability = item.capability ?? 'llm'
    setFormState((prev) => {
      if (capability === 'llm') {
        return {
          ...prev,
          apiProvider: item.provider,
          apiModel: item.modelId,
          apiKey: prev.providerKeys?.[item.provider] ?? ''
        }
      }
      if (capability === 'live') {
        return {
          ...prev,
          activeLiveModelId: prev.activeLiveModelId === item.modelId ? null : item.modelId
        }
      }
      if (capability === 'stt') {
        return {
          ...prev,
          activeSttModelId: prev.activeSttModelId === item.modelId ? null : item.modelId
        }
      }
      return {
        ...prev,
        activeTtsModelId: prev.activeTtsModelId === item.modelId ? null : item.modelId
      }
    })
  }

  function handleToggleCloudAvailability(id: string): void {
    if (!effectiveAdminView) return
    setFormState((prev) => ({
      ...prev,
      cloudCatalog: prev.cloudCatalog.map((m) =>
        m.id === id ? { ...m, enabledForUsers: !m.enabledForUsers } : m
      )
    }))
  }

  function handleRemoveCatalogModel(id: string): void {
    if (!effectiveAdminView) return
    const target = formState.cloudCatalog.find((m) => m.id === id)
    if (!target) return

    const targetCapability = target.capability ?? 'llm'
    if (targetCapability === 'llm') {
      const remainingLlm = formState.cloudCatalog.filter(
        (m) => (m.capability ?? 'llm') === 'llm' && m.id !== id
      )
      if (remainingLlm.length === 0) {
        onNotify('Debe permanecer al menos 1 modelo LLM en el catálogo habilitado.')
        return
      }
    }

    setFormState((prev) => {
      const nextCatalog = prev.cloudCatalog.filter((m) => m.id !== id)
      const nextState: AIModelSettings = { ...prev, cloudCatalog: nextCatalog }

      if (
        targetCapability === 'llm' &&
        prev.apiProvider === target.provider &&
        prev.apiModel === target.modelId
      ) {
        const fallbackLlm = nextCatalog.find((m) => (m.capability ?? 'llm') === 'llm')
        if (fallbackLlm) {
          nextState.apiProvider = fallbackLlm.provider
          nextState.apiModel = fallbackLlm.modelId
          nextState.apiKey = prev.providerKeys?.[fallbackLlm.provider] ?? ''
        }
      } else if (targetCapability === 'live' && prev.activeLiveModelId === target.modelId) {
        nextState.activeLiveModelId = null
      } else if (targetCapability === 'stt' && prev.activeSttModelId === target.modelId) {
        nextState.activeSttModelId = null
      } else if (targetCapability === 'tts' && prev.activeTtsModelId === target.modelId) {
        nextState.activeTtsModelId = null
      }

      return nextState
    })
  }

  function handleToggleDiscoveredModel(model: DiscoveredCloudModelItem): void {
    if (!effectiveAdminView) return
    const existing = formState.cloudCatalog.find(
      (m) => m.provider === inspectedProvider && m.modelId === model.modelId
    )
    if (existing) {
      handleRemoveCatalogModel(existing.id)
      return
    }

    const created: CloudModelCatalogItem = {
      id: `cloud-${inspectedProvider}-${model.modelId}`,
      provider: inspectedProvider,
      modelId: model.modelId,
      displayName: model.displayName,
      contextWindowLabel: model.contextWindowLabel,
      supportsVision: model.supportsVision,
      enabledForUsers: true,
      capability: model.capability,
      supportsTools: model.supportsTools,
      isDeprecated: model.isDeprecated
    }

    setFormState((prev) => ({
      ...prev,
      cloudCatalog: [...prev.cloudCatalog, created]
    }))
  }

  function handleAddManualModel(): void {
    if (!effectiveAdminView) return
    const trimmed = manualModelId.trim()
    if (!trimmed) return

    const duplicate = formState.cloudCatalog.some(
      (m) =>
        m.provider === inspectedProvider &&
        m.modelId.toLowerCase() === trimmed.toLowerCase()
    )
    if (duplicate) {
      onNotify(`"${trimmed}" ya forma parte del catálogo de ${inspectedProvider}.`)
      return
    }

    const created: CloudModelCatalogItem = {
      id: `cloud-${inspectedProvider}-${trimmed}`,
      provider: inspectedProvider,
      modelId: trimmed,
      displayName: trimmed,
      contextWindowLabel: '128K+ tokens',
      supportsVision: true,
      enabledForUsers: true,
      capability: activeCapability,
      supportsTools: activeCapability === 'llm' || activeCapability === 'live',
      isDeprecated: false
    }

    setFormState((prev) => ({
      ...prev,
      cloudCatalog: [...prev.cloudCatalog, created]
    }))
    setManualModelId('')
    setShowManualInput(false)
    onNotify(`Modelo "${trimmed}" agregado a ${activeCapabilityLabel}.`)
  }

  return {
    showApiKey,
    setShowApiKey,
    testingProxy,
    inspectedProvider,
    activeCapability,
    setActiveCapability,
    discovering,
    inspectedDiscovery,
    discoveredForCapability,
    catalogForCapability,
    currentProviderKey,
    activeProviderLabel,
    activeCapabilityLabel,
    hasSavedMask,
    hasNewDraftKey,
    showManualInput,
    setShowManualInput,
    manualModelId,
    setManualModelId,
    getProviderStatusMeta,
    isModelActiveInCapability,
    handleProviderKeyChange,
    handleSelectProvider,
    handleDiscoverModels,
    handleTestProxy,
    handleActivateCloudModel,
    handleToggleCloudAvailability,
    handleRemoveCatalogModel,
    handleToggleDiscoveredModel,
    handleAddManualModel
  }
}
