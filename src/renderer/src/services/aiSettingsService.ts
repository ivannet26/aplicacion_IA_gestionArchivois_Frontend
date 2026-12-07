import { apiRequest } from '@renderer/services/apiClient'
import type {
  AiChatMessage,
  CloudAiProvider,
  CloudModelCatalogItem,
  CloudProviderStatusItem,
  DiscoveredCloudModelItem,
  ProviderVerificationStatus
} from '@renderer/types/aiSettings.types'

export type { CloudAiProvider }

export interface AiProviderStatusDto {
  providerKey: CloudAiProvider
  displayName: string
  hasApiKey: boolean
  apiKeyMasked: string | null
  verificationStatus?: ProviderVerificationStatus
  lastVerifiedAt?: string | null
}

export interface CloudAiSettingsDto {
  apiProvider: CloudAiProvider
  apiModel: string
  apiEndpoint: string
  autoFallbackToLocalOnQuota: boolean
  hasApiKey: boolean
  apiKeyMasked: string | null
  providers: AiProviderStatusDto[]
  cloudCatalog: CloudModelCatalogItem[]
  activeLiveModelId?: string | null
  activeSttModelId?: string | null
  activeTtsModelId?: string | null
}

export interface UpdateCloudAiSettingsDto {
  apiProvider: CloudAiProvider
  apiModel: string
  apiEndpoint: string
  autoFallbackToLocalOnQuota: boolean
  apiKey?: string
  providerApiKeys?: Partial<Record<CloudAiProvider, string>>
  cloudCatalog: CloudModelCatalogItem[]
  activeLiveModelId?: string | null
  activeSttModelId?: string | null
  activeTtsModelId?: string | null
}

export interface TestCloudProxyResponseDto {
  ok: boolean
  provider: CloudAiProvider
  model: string
  hasApiKey: boolean
  latencyMs: number
  message: string
  verificationStatus?: ProviderVerificationStatus
}

export interface DiscoverProviderModelsResponseDto {
  provider: CloudAiProvider
  verificationStatus: ProviderVerificationStatus
  models: DiscoveredCloudModelItem[]
}

export async function fetchCloudAiSettings(): Promise<CloudAiSettingsDto> {
  return apiRequest<CloudAiSettingsDto>('/ai/settings', {
    method: 'GET'
  })
}

export async function updateCloudAiSettings(
  payload: UpdateCloudAiSettingsDto
): Promise<CloudAiSettingsDto> {
  return apiRequest<CloudAiSettingsDto>('/ai/settings', {
    method: 'PUT',
    body: JSON.stringify(payload)
  })
}

export function extractProviderMasks(
  providers: AiProviderStatusDto[]
): Partial<Record<CloudAiProvider, string>> {
  const masks: Partial<Record<CloudAiProvider, string>> = {}
  for (const item of providers) {
    masks[item.providerKey] = item.apiKeyMasked ?? ''
  }
  return masks
}

export function extractProviderStatuses(
  providers: AiProviderStatusDto[]
): Partial<Record<CloudAiProvider, CloudProviderStatusItem>> {
  const statuses: Partial<Record<CloudAiProvider, CloudProviderStatusItem>> = {}
  for (const item of providers) {
    statuses[item.providerKey] = {
      providerKey: item.providerKey,
      displayName: item.displayName,
      hasApiKey: item.hasApiKey,
      apiKeyMasked: item.apiKeyMasked,
      verificationStatus: item.verificationStatus ?? 'unverified',
      lastVerifiedAt: item.lastVerifiedAt ?? null
    }
  }
  return statuses
}

export async function discoverProviderModels(
  provider: CloudAiProvider,
  apiKey?: string
): Promise<DiscoverProviderModelsResponseDto> {
  const cleanKey = apiKey?.trim()
  return apiRequest<DiscoverProviderModelsResponseDto>(`/ai/providers/${provider}/discover`, {
    method: 'POST',
    body: JSON.stringify({
      apiKey: cleanKey && !cleanKey.includes('•') ? cleanKey : undefined
    })
  })
}

export async function testCloudProxyConnection(
  apiEndpoint?: string
): Promise<TestCloudProxyResponseDto> {
  return apiRequest<TestCloudProxyResponseDto>('/ai/test-proxy', {
    method: 'POST',
    baseUrlOverride: apiEndpoint
  })
}

export interface AiCloudChatRequestDto {
  messages: AiChatMessage[]
  modelId?: string
  temperature?: number
}

export interface AiCloudChatResponseDto {
  reply: string
  provider: CloudAiProvider
  modelId: string
  latencyMs: number
}

export async function sendCloudAiChat(
  payload: AiCloudChatRequestDto
): Promise<AiCloudChatResponseDto> {
  return apiRequest<AiCloudChatResponseDto>('/ai/chat', {
    method: 'POST',
    body: JSON.stringify(payload)
  })
}
