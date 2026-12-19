import type { KeyPingResult } from '@/types/api'

export type GatewayProtocol = 'openai' | 'anthropic'

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {}
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function visibleText(content: unknown): string {
  if (!Array.isArray(content)) return text(content)
  // Thinking, tool calls and other non-text blocks are not model replies.
  return content
    .filter((block) => block?.type === 'text' && typeof block.text === 'string')
    .map((block) => block.text)
    .join('')
    .trim()
}

export function parseGatewayReply(
  protocol: GatewayProtocol,
  status: number,
  rawText: string
): Pick<KeyPingResult, 'ok' | 'reply' | 'tokens'> {
  const httpError = status < 200 || status >= 300
  let data: Record<string, unknown>
  try {
    data = record(JSON.parse(rawText))
  } catch {
    const reply = httpError ? (rawText.trim() || `HTTP ${status}`) : '网关未返回有效的 JSON 回复'
    return { ok: false, reply: reply.slice(0, 160) }
  }

  const choice = record(Array.isArray(data.choices) ? data.choices[0] : undefined)
  const error = data.error || choice.error
  const reason = protocol === 'anthropic' ? data.stop_reason : choice.finish_reason
  const message = text(record(error).message) || text(error) || text(data.message)
  if (httpError || error || data.type === 'error' || reason === 'error') {
    const reply = message || (httpError ? `HTTP ${status}` : '网关返回错误')
    return { ok: false, reply: reply.slice(0, 160) }
  }

  const content = protocol === 'anthropic' ? data.content : record(choice.message).content
  const reply = visibleText(content)
  if (!reply) {
    const truncated = reason === 'length' || reason === 'max_tokens'
    const fallback = truncated ? '达到输出上限，未收到文本回复' : '未收到模型的文本回复'
    return { ok: false, reply: message.slice(0, 160) || fallback }
  }

  const usage = record(data.usage)
  const input = usage.input_tokens ?? usage.prompt_tokens
  const output = usage.output_tokens ?? usage.completion_tokens
  const tokens = typeof usage.total_tokens === 'number'
    ? usage.total_tokens
    : typeof input === 'number' && typeof output === 'number' ? input + output : '—'
  return { ok: true, reply: reply.slice(0, 120), tokens }
}
