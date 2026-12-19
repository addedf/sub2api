import assert from 'node:assert/strict'
import test from 'node:test'
import { parseGatewayReply } from '../src/utils/gatewayReply.ts'

function chat(content, usage, finish_reason = 'stop') {
  return JSON.stringify({ choices: [{ message: { content }, finish_reason }], usage })
}

test('OpenAI uses visible chat content and token totals', () => {
  assert.deepEqual(parseGatewayReply('openai', 200, chat('  PONG\n', { total_tokens: 35 })), {
    ok: true, reply: 'PONG', tokens: 35,
  })
  const content = [{ type: 'text', text: 'PO' }, { type: 'text', text: 'NG' }]
  const usage = { prompt_tokens: 2, completion_tokens: 3 }
  assert.deepEqual(parseGatewayReply('openai', 200, chat(content, usage)), {
    ok: true, reply: 'PONG', tokens: 5,
  })
})

test('Anthropic hides thinking and joins visible blocks in order', () => {
  const body = JSON.stringify({
    content: [
      { type: 'thinking', thinking: 'internal' },
      { type: 'text', text: 'Hello ' },
      { type: 'tool_use', text: 'ignored' },
      { type: 'text', text: 'world' },
    ],
    usage: { input_tokens: 14, output_tokens: 56 },
  })
  assert.deepEqual(parseGatewayReply('anthropic', 200, body), {
    ok: true, reply: 'Hello world', tokens: 70,
  })
})

test('an empty, malformed or non-text response never passes on HTTP 200', () => {
  for (const raw of ['', 'not JSON', 'null', '{}', '[]', chat(' '), chat(null), chat({})]) {
    assert.equal(parseGatewayReply('openai', 200, raw).ok, false)
  }
  const thinking = JSON.stringify({ content: [{ type: 'thinking', thinking: 'internal' }] })
  const result = parseGatewayReply('anthropic', 200, thinking)
  assert.equal(result.ok, false)
  assert.doesNotMatch(result.reply, /internal|200 OK/)
})

test('running out of tokens before visible output is reported as a failure', () => {
  const openai = chat('', undefined, 'length')
  const anthropic = JSON.stringify({ content: [], stop_reason: 'max_tokens' })
  for (const [protocol, body] of [['openai', openai], ['anthropic', anthropic]]) {
    const result = parseGatewayReply(protocol, 200, body)
    assert.equal(result.ok, false)
    assert.match(result.reply, /上限/)
  }
})

test('API errors override even a successful HTTP status and partial output', () => {
  const body = JSON.stringify({ ...JSON.parse(chat('PONG')), error: { message: 'quota exceeded' } })
  assert.deepEqual(parseGatewayReply('openai', 200, body), { ok: false, reply: 'quota exceeded' })
  assert.deepEqual(parseGatewayReply('anthropic', 200, '{"error":"invalid model"}'), {
    ok: false, reply: 'invalid model',
  })
  assert.deepEqual(parseGatewayReply('openai', 401, chat('PONG')), { ok: false, reply: 'HTTP 401' })
  assert.deepEqual(parseGatewayReply('openai', 502, 'Bad gateway'), { ok: false, reply: 'Bad gateway' })
})
