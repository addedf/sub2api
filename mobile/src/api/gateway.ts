import { buildGatewayUrl } from './url'
import type { KeyPingResult } from '@/types/api'

export type GatewayProtocol = 'openai' | 'anthropic'

export interface TestConnectivityOptions {
  apiKey: string
  model: string
  protocol: GatewayProtocol
  prompt?: string
  signal?: AbortSignal
}

/**
 * Direct gateway model connectivity test against sub2api:
 * - OpenAI protocol: POST /v1/chat/completions (Authorization: Bearer <api_key>)
 * - Anthropic protocol: POST /v1/messages (x-api-key: <api_key>, anthropic-version: 2023-06-01)
 */
export async function testModelConnectivity(
  options: TestConnectivityOptions
): Promise<KeyPingResult> {
  const {
    apiKey,
    model,
    protocol,
    prompt = 'Reply PONG only.',
    signal,
  } = options

  const endpoint = protocol === 'anthropic' ? '/v1/messages' : '/v1/chat/completions'
  const url = buildGatewayUrl(endpoint)
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }

  let body: Record<string, unknown>
  if (protocol === 'anthropic') {
    headers['x-api-key'] = apiKey
    headers['anthropic-version'] = '2023-06-01'
    body = {
      model,
      max_tokens: 32,
      messages: [{ role: 'user', content: prompt }],
    }
  } else {
    headers['Authorization'] = `Bearer ${apiKey}`
    body = {
      model,
      max_tokens: 32,
      messages: [{ role: 'user', content: prompt }],
    }
  }

  const startedAt = performance.now()
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal,
    })
    const ms = Math.max(1, Math.round(performance.now() - startedAt))
    const rawText = await res.text()
    let data: Record<string, any> = {}
    try {
      data = rawText ? (JSON.parse(rawText) as Record<string, any>) : {}
    } catch {
      data = { message: rawText.slice(0, 140) }
    }

    if (!res.ok) {
      const errMsg =
        data?.error?.message ||
        data?.message ||
        (typeof data?.error === 'string' ? data.error : '') ||
        `HTTP ${res.status}`
      return {
        ok: false,
        status: res.status,
        ms,
        model,
        reply: String(errMsg).slice(0, 160),
        testedAt: Date.now(),
      }
    }

    const reply =
      protocol === 'anthropic'
        ? data?.content?.[0]?.text || '200 OK'
        : data?.choices?.[0]?.message?.content || '200 OK'

    const usage = data?.usage
    const tokens = usage
      ? usage.total_tokens ?? (Number(usage.input_tokens || 0) + Number(usage.output_tokens || 0))
      : '—'

    return {
      ok: true,
      status: res.status,
      ms,
      model,
      tokens,
      reply: String(reply).trim().slice(0, 120) || '200 OK',
      testedAt: Date.now(),
    }
  } catch (err) {
    const ms = Math.max(1, Math.round(performance.now() - startedAt))
    const message = err instanceof Error ? err.message : '网络连接异常'
    return {
      ok: false,
      status: 0,
      ms,
      model,
      reply: message,
      testedAt: Date.now(),
    }
  }
}

export const gatewayAPI = {
  testModelConnectivity,
}
