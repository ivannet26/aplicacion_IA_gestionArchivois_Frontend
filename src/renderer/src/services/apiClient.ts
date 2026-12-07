import { supabase } from './supabaseClient'
import type { BackendErrorPayload } from '@renderer/types/auth'

const DEFAULT_API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000')
  .trim()
  .replace(/\/+$/, '')

let runtimeAiBaseUrl: string | null = null

export function normalizeApiBaseUrl(rawEndpoint?: string | null): string | null {
  if (typeof rawEndpoint !== 'string' || rawEndpoint.trim().length === 0) {
    return null
  }
  const trimmed = rawEndpoint.trim().replace(/\/+$/, '')
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null
    }
    const cleanPath = parsed.pathname.replace(/\/+$/, '').replace(/\/ai$/i, '')
    return `${parsed.origin}${cleanPath}`
  } catch {
    return null
  }
}

export function setRuntimeAiApiEndpoint(rawEndpoint?: string | null): void {
  runtimeAiBaseUrl = normalizeApiBaseUrl(rawEndpoint)
}

export function getResolvedAiApiBaseUrl(): string {
  return runtimeAiBaseUrl ?? DEFAULT_API_BASE_URL
}

export class BackendApiError extends Error {
  readonly statusCode: number
  readonly code: string
  readonly details: unknown
  readonly requestId: string | null

  constructor(
    message: string,
    options: {
      statusCode: number
      code?: string
      details?: unknown
      requestId?: string | null
    }
  ) {
    super(message)
    this.name = 'BackendApiError'
    this.statusCode = options.statusCode
    this.code = options.code ?? 'api_error'
    this.details = options.details ?? null
    this.requestId = options.requestId ?? null
  }
}

interface ApiRequestOptions extends Omit<RequestInit, 'headers'> {
  headers?: Record<string, string>
  accessToken?: string
  baseUrlOverride?: string
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const { accessToken, baseUrlOverride, headers = {}, ...rest } = options

  let token = accessToken
  if (!token) {
    const { data } = await supabase.auth.getSession()
    token = data.session?.access_token
  }

  const requestHeaders: Record<string, string> = {
    Accept: 'application/json',
    ...headers
  }

  if (rest.body && !requestHeaders['Content-Type']) {
    requestHeaders['Content-Type'] = 'application/json'
  }

  if (token) {
    requestHeaders['Authorization'] = `Bearer ${token}`
  }

  const overrideBase = normalizeApiBaseUrl(baseUrlOverride)
  const baseUrl =
    overrideBase ?? (path.startsWith('/ai') && runtimeAiBaseUrl ? runtimeAiBaseUrl : DEFAULT_API_BASE_URL)
  const targetUrl = `${baseUrl}${path}`

  let response: Response
  try {
    response = await fetch(targetUrl, {
      ...rest,
      headers: requestHeaders
    })
  } catch (err: unknown) {
    const detail = err instanceof Error ? `${err.name}: ${err.message}` : String(err)
    throw new BackendApiError(
      `No se pudo conectar con el servidor de GM Ingenieros (${targetUrl}): ${detail}`,
      { statusCode: 0, code: 'network_error' }
    )
  }

  if (!response.ok) {
    let payload: BackendErrorPayload | null = null
    try {
      payload = (await response.json()) as BackendErrorPayload
    } catch {
      payload = null
    }

    const errObj = payload?.error
    throw new BackendApiError(
      errObj?.message ?? `Error del servidor (HTTP ${response.status})`,
      {
        statusCode: response.status,
        code: errObj?.code ?? 'http_error',
        details: errObj?.details ?? null,
        requestId: errObj?.request_id ?? response.headers.get('X-Request-ID')
      }
    )
  }

  return (await response.json()) as T
}
