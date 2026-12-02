export type SettingsCategoryId = 'general' | 'modelos' | 'apariencia' | 'soporte'

export type AIProviderMode = 'api' | 'local'

export type LocalModelTierId = 'tier-2gb' | 'tier-4gb' | 'tier-8gb'

export type LocalModelInstallStatus = 'not_installed' | 'downloading' | 'ready' | 'running'

export interface LocalModelCatalogItem {
  id: string
  name: string
  tier: LocalModelTierId
  tierLabel: string
  quantization: 'Q4_K_M' | 'Q8_0'
  diskSizeGb: number
  vramRequiredLabel: string
  recommendedGpu: string
  contextWindowLabel: string
  downloadUrl: string
  capabilitiesNote: string
  installStatus: LocalModelInstallStatus
  downloadProgress: number
  recommended?: boolean
}

export type CloudAiProvider = 'gemini' | 'openai' | 'anthropic'

export type ModelCapability = 'llm' | 'live' | 'stt' | 'tts'

export type ProviderVerificationStatus = 'unverified' | 'valid' | 'invalid' | 'quota_exceeded'

export interface CloudProviderStatusItem {
  providerKey: CloudAiProvider
  displayName: string
  hasApiKey: boolean
  apiKeyMasked: string | null
  verificationStatus: ProviderVerificationStatus
  lastVerifiedAt: string | null
}

export interface DiscoveredCloudModelItem {
  modelId: string
  displayName: string
  capability: ModelCapability
  contextWindowLabel: string
  supportsVision: boolean
  supportsTools: boolean
  isDeprecated: boolean
  alreadyEnabled?: boolean
}

export interface CloudModelCatalogItem {
  id: string
  provider: CloudAiProvider
  modelId: string
  displayName: string
  contextWindowLabel: string
  supportsVision: boolean
  enabledForUsers: boolean
  capability?: ModelCapability
  supportsTools?: boolean
  isDeprecated?: boolean
}

export type VoicePipelineMode = 'local-cpu-unified' | 'cloud-stt-tts' | 'gemini-live'

export type VoiceProfileId = 'capri-es' | 'jarvis-es' | 'clara-es'

export interface AIModelSettings {
  mode: AIProviderMode
  autoFallbackToLocalOnQuota: boolean
  apiProvider: CloudAiProvider
  apiModel: string
  apiKey: string
  providerKeys?: Partial<Record<CloudAiProvider, string>>
  providerStatuses?: Partial<Record<CloudAiProvider, CloudProviderStatusItem>>
  apiEndpoint: string
  useCorporateProxy: boolean
  cloudCatalog: CloudModelCatalogItem[]
  activeLiveModelId?: string | null
  activeSttModelId?: string | null
  activeTtsModelId?: string | null
  localEngine: 'llama-server' | 'llamacpp' | 'ollama' | 'vllm'
  localBaseUrl: string
  localModelName: string
  selectedLocalModelId: string
  localContextWindow: number
  quantizeKvCache: boolean
  disableThinkingOnToolCalls: boolean
  localCatalog: LocalModelCatalogItem[]
  voicePipelineMode: VoicePipelineMode
  voiceEngine: 'whisper-piper-local' | 'gemini-live' | 'elevenlabs'
  voiceProfile: 'capri-es' | 'jarvis-es' | 'clara-es'
  voiceSpeed: number
  voiceVolume: number
  autoListenWakeWord: boolean
}

export interface DiscoverSessionEntry {
  models: DiscoveredCloudModelItem[]
  verificationStatus: ProviderVerificationStatus
  inspectedKey: string
}

export interface ProviderBadgeMeta {
  label: string
  dotClass: string
  badgeClass: string
}

export interface AiChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export type AiInferenceEngineSource = 'cloud' | 'local' | 'local-fallback'

export interface AiInferenceResult {
  reply: string
  engine: AiInferenceEngineSource
  provider: CloudAiProvider | 'local'
  modelId: string
  latencyMs: number
  fallbackReason?: string
}

export interface AiSttRequestDto {
  audioBase64: string
  mimeType: string
  glossaryHint?: string
  modelId?: string
}

export interface AiSttResponseDto {
  transcript: string
  provider: CloudAiProvider
  modelId: string
  latencyMs: number
}

export interface AiTtsRequestDto {
  text: string
  voiceProfile?: VoiceProfileId
  modelId?: string
}

export interface AiTtsResponseDto {
  audioBase64: string
  mimeType: string
  provider: CloudAiProvider
  modelId: string
  voiceName: string
  latencyMs: number
}

