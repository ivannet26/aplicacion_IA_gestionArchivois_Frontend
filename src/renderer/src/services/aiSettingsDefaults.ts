import {
  extractProviderMasks,
  extractProviderStatuses,
  type CloudAiSettingsDto,
  type UpdateCloudAiSettingsDto
} from '@renderer/services/aiSettingsService'
import type {
  AIModelSettings,
  CloudAiProvider,
  ModelCapability
} from '@renderer/types/aiSettings.types'

export const CLOUD_PROVIDERS: readonly {
  id: CloudAiProvider
  label: string
  subtitle: string
}[] = [
  { id: 'gemini', label: 'Gemini', subtitle: 'Google AI / Live' },
  { id: 'openai', label: 'OpenAI', subtitle: 'GPT / Realtime' },
  { id: 'anthropic', label: 'Claude', subtitle: 'Anthropic API' }
] as const

export const MODEL_CAPABILITIES: readonly { id: ModelCapability; label: string }[] = [
  { id: 'llm', label: 'LLM · Chat' },
  { id: 'live', label: 'Voz Live' },
  { id: 'stt', label: 'Audio → Texto' },
  { id: 'tts', label: 'Texto → Audio' }
] as const

export const DEFAULT_AI_SETTINGS: AIModelSettings = {
  mode: 'api',
  autoFallbackToLocalOnQuota: true,
  apiProvider: 'gemini',
  apiModel: 'gemini-3.8-flash',
  apiKey: '',
  apiEndpoint: 'http://127.0.0.1:8000/ai',
  useCorporateProxy: true,
  cloudCatalog: [
    {
      id: 'cloud-gemini-3.8-flash',
      provider: 'gemini',
      modelId: 'gemini-3.8-flash',
      displayName: 'Gemini 3.8 Flash',
      contextWindowLabel: '1M tokens',
      supportsVision: true,
      enabledForUsers: true,
      capability: 'llm',
      supportsTools: true,
      isDeprecated: false
    }
  ],
  providerStatuses: {},
  activeLiveModelId: null,
  activeSttModelId: null,
  activeTtsModelId: null,
  localEngine: 'llama-server',
  localBaseUrl: 'http://127.0.0.1:8080/v1',
  localModelName: 'Qwen3.5-4B',
  selectedLocalModelId: 'qwen3.5-4b-q4',
  localContextWindow: 8192,
  quantizeKvCache: true,
  disableThinkingOnToolCalls: true,
  localCatalog: [
    {
      id: 'qwen3.5-2b-q4',
      name: 'Qwen 3.5 · 2B Instruct',
      tier: 'tier-2gb',
      tierLabel: '2 GB VRAM',
      quantization: 'Q4_K_M',
      diskSizeGb: 1.3,
      vramRequiredLabel: '~1.8 GB VRAM',
      recommendedGpu: 'Laptops / Gráficos integrados',
      contextWindowLabel: '8K ctx (DeltaNet)',
      downloadUrl:
        'https://huggingface.co/lmstudio-community/Qwen3.5-2B-GGUF/resolve/main/Qwen3.5-2B-Q4_K_M.gguf',
      capabilitiesNote: 'Solo texto + OCR/PDF vía herramientas (ahorra VRAM)',
      installStatus: 'not_installed',
      downloadProgress: 0
    },
    {
      id: 'qwen3.5-4b-q4',
      name: 'Qwen 3.5 · 4B Instruct',
      tier: 'tier-4gb',
      tierLabel: '4 GB VRAM',
      quantization: 'Q4_K_M',
      diskSizeGb: 2.7,
      vramRequiredLabel: '~3.5 GB VRAM',
      recommendedGpu: 'GTX 1650 / RTX 3050 4GB+',
      contextWindowLabel: '16K ctx (DeltaNet)',
      downloadUrl:
        'https://huggingface.co/lmstudio-community/Qwen3.5-4B-GGUF/resolve/main/Qwen3.5-4B-Q4_K_M.gguf',
      capabilitiesNote: '79.1% MMLU-Pro · Ideal texto, Tool Calling y Drive',
      installStatus: 'not_installed',
      downloadProgress: 0,
      recommended: true
    },
    {
      id: 'qwen3.5-9b-q4',
      name: 'Qwen 3.5 · 9B Instruct',
      tier: 'tier-8gb',
      tierLabel: '8 GB VRAM',
      quantization: 'Q4_K_M',
      diskSizeGb: 5.4,
      vramRequiredLabel: '~7.0 GB VRAM',
      recommendedGpu: 'RTX 3060 / 4060 8GB+',
      contextWindowLabel: '16K–32K ctx',
      downloadUrl:
        'https://huggingface.co/lmstudio-community/Qwen3.5-9B-GGUF/resolve/main/Qwen3.5-9B-Q4_K_M.gguf',
      capabilitiesNote: '82.5% MMLU-Pro · Máximo nivel CAD/LISP y metrados',
      installStatus: 'not_installed',
      downloadProgress: 0
    }
  ],
  voicePipelineMode: 'cloud-stt-tts',
  voiceEngine: 'elevenlabs',
  voiceProfile: 'capri-es',
  voiceSpeed: 1.0,
  voiceVolume: 0.8,
  autoListenWakeWord: false
}


export function mergeRemoteCloudSettings(
  prev: AIModelSettings,
  remote: CloudAiSettingsDto
): AIModelSettings {
  return {
    ...prev,
    apiProvider: remote.apiProvider,
    apiModel: remote.apiModel,
    apiEndpoint: remote.apiEndpoint,
    autoFallbackToLocalOnQuota: remote.autoFallbackToLocalOnQuota,
    apiKey: remote.apiKeyMasked ?? '',
    providerKeys: extractProviderMasks(remote.providers),
    providerStatuses: extractProviderStatuses(remote.providers),
    activeLiveModelId: remote.activeLiveModelId ?? null,
    activeSttModelId: remote.activeSttModelId ?? null,
    activeTtsModelId: remote.activeTtsModelId ?? null,
    cloudCatalog: remote.cloudCatalog.length > 0 ? remote.cloudCatalog : prev.cloudCatalog
  }
}

export function buildUpdateCloudAiPayload(snapshot: AIModelSettings): UpdateCloudAiSettingsDto {
  const rawKey = snapshot.apiKey.trim()
  const providerApiKeys: Partial<Record<CloudAiProvider, string>> = {}

  if (snapshot.providerKeys) {
    for (const providerKey of ['gemini', 'openai', 'anthropic'] as const) {
      const candidate = snapshot.providerKeys[providerKey]?.trim()
      if (candidate && !candidate.includes('•')) {
        providerApiKeys[providerKey] = candidate
      }
    }
  }

  if (rawKey.length > 0 && !rawKey.includes('•')) {
    providerApiKeys[snapshot.apiProvider] = rawKey
  }

  return {
    apiProvider: snapshot.apiProvider,
    apiModel: snapshot.apiModel,
    apiEndpoint: snapshot.apiEndpoint,
    autoFallbackToLocalOnQuota: snapshot.autoFallbackToLocalOnQuota,
    apiKey: rawKey.length > 0 && !rawKey.includes('•') ? rawKey : undefined,
    providerApiKeys: Object.keys(providerApiKeys).length > 0 ? providerApiKeys : undefined,
    cloudCatalog: snapshot.cloudCatalog,
    activeLiveModelId: snapshot.activeLiveModelId ?? null,
    activeSttModelId: snapshot.activeSttModelId ?? null,
    activeTtsModelId: snapshot.activeTtsModelId ?? null
  }
}
