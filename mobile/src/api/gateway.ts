import { buildGatewayUrl } from './url'
import type { KeyPingResult } from '@/types/api'
import { parseGatewayReply, type GatewayProtocol } from '@/utils/gatewayReply'

export type { GatewayProtocol }

export interface TestConnectivityOptions {
  apiKey: string
  model: string
  protocol: GatewayProtocol
  platform?: string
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

  if (protocol === 'anthropic') {
    headers['x-api-key'] = apiKey
    headers['anthropic-version'] = '2023-06-01'
  } else {
    headers['Authorization'] = `Bearer ${apiKey}`
  }
  const body = {
    model,
    // Go reasoning models count thinking toward the same limit as the visible answer.
    max_tokens: options.platform === 'opencode_go' ? 512 : 32,
    messages: [{ role: 'user', content: prompt }],
  }

  const startedAt = performance.now()
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal,
    })
    const rawText = await res.text()
    return {
      ...parseGatewayReply(protocol, res.status, rawText),
      status: res.status,
      ms: Math.max(1, Math.round(performance.now() - startedAt)),
      model,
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
