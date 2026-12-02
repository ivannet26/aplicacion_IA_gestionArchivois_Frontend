import { BackendApiError } from '@renderer/services/apiClient'
import { sendCloudAiChat } from '@renderer/services/aiSettingsService'
import type {
  AIModelSettings,
  AiChatMessage,
  AiInferenceResult
} from '@renderer/types/aiSettings.types'

const CAPRI_SYSTEM_PROMPT =
  'Eres Capri, la asistente virtual corporativa de GM Ingenieros. Responde siempre en español de forma clara, precisa y útil para el equipo de ingeniería.'

function formatLocalModelLabel(rawModel: string | undefined, fallbackName: string): string {
  const cleanFallback = fallbackName.trim()
  if (cleanFallback) return cleanFallback
  if (!rawModel) return 'Modelo local'
  const baseName = rawModel.split(/[/\\]/).pop() ?? rawModel
  return baseName.replace(/\.gguf$/i, '') || 'Modelo local'
}

function withCapriSystemPrompt(messages: AiChatMessage[]): AiChatMessage[] {
  if (messages.some((m) => m.role === 'system')) {
    return messages
  }
  return [{ role: 'system', content: CAPRI_SYSTEM_PROMPT }, ...messages]
}

async function runLocalChat(
  settings: AIModelSettings,
  messages: AiChatMessage[],
  temperature: number
): Promise<AiInferenceResult> {
  const bridge = window.localAiBridge
  if (!bridge) {
    throw new Error(
      'El runtime local solo está disponible dentro de la aplicación de escritorio Electron.'
    )
  }

  const res = await bridge.chatCompletion({
    baseUrl: settings.localBaseUrl,
    model: settings.localModelName || settings.selectedLocalModelId,
    messages,
    temperature,
    disableThinking: settings.disableThinkingOnToolCalls
  })

  if (!res.ok || !res.reply) {
    throw new Error(res.message || 'No se pudo obtener respuesta del modelo local.')
  }

  return {
    reply: res.reply,
    engine: 'local',
    provider: 'local',
    modelId: formatLocalModelLabel(res.model, settings.localModelName),
    latencyMs: res.latencyMs
  }
}

export async function runCapriChat(
  settings: AIModelSettings,
  messages: AiChatMessage[],
  options?: { modelId?: string; temperature?: number }
): Promise<AiInferenceResult> {
  const temperature = options?.temperature ?? 0.3
  const preparedMessages = withCapriSystemPrompt(messages)

  if (settings.mode === 'local') {
    return runLocalChat(settings, preparedMessages, temperature)
  }

  try {
    const cloudResult = await sendCloudAiChat({
      messages: preparedMessages,
      modelId: options?.modelId ?? settings.apiModel,
      temperature
    })
    return {
      reply: cloudResult.reply,
      engine: 'cloud',
      provider: cloudResult.provider,
      modelId: cloudResult.modelId,
      latencyMs: cloudResult.latencyMs
    }
  } catch (err) {
    const shouldFallback =
      settings.autoFallbackToLocalOnQuota &&
      Boolean(window.localAiBridge) &&
      err instanceof BackendApiError &&
      (err.statusCode === 429 ||
        err.code === 'cloud_quota_exceeded' ||
        err.statusCode === 503 ||
        err.code === 'provider_overloaded' ||
        err.statusCode === 0)

    if (!shouldFallback) {
      throw err
    }

    try {
      const localResult = await runLocalChat(settings, preparedMessages, temperature)
      return {
        ...localResult,
        engine: 'local-fallback',
        fallbackReason: err instanceof Error ? err.message : 'Cuota Cloud excedida'
      }
    } catch (localErr) {
      const cloudMsg = err instanceof Error ? err.message : 'Error en proveedor Cloud'
      const localMsg =
        localErr instanceof Error ? localErr.message : 'Motor local no disponible'
      throw new Error(`${cloudMsg} · Respaldo local tampoco respondió: ${localMsg}`, {
        cause: localErr
      })
    }
  }
}
