import test from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { loadConfigFromFile } from 'vite'
import { newGoogleFlow } from '../src/utils/googleOAuth.ts'

test('local OAuth callback keeps Web and mobile on their original ports', async (t) => {
  const saved = process.env.VITE_API_TARGET
  t.after(() => {
    if (saved === undefined) delete process.env.VITE_API_TARGET
    else process.env.VITE_API_TARGET = saved
  })
  process.env.VITE_API_TARGET = 'http://127.0.0.1:18080'
  const { config } = await loadConfigFromFile({ command: 'serve', mode: 'development' })
  const proxy = new EventEmitter()
  config.server.proxy['/api'].configure(proxy)
  const web = 'http://localhost:18080/auth/oauth/callback'
  const path = '/api/v1/auth/oauth/google/callback?code=sample'
  const redirect = newGoogleFlow('/keys').redirect

  function viaProxy(value, location, host = 'localhost:5174', url = path) {
    const cookie = value && 'other=1; email_oauth_redirect=' + Buffer.from(value).toString('base64url') + '; end=1'
    const res = { headers: { location } }
    proxy.emit('proxyRes', res, { url, headers: { host, cookie } })
    return res.headers.location
  }

  for (const suffix of ['', '#error=provider_error', '#access_token=sample&redirect=%252Fkeys']) {
    assert.equal(viaProxy(redirect, web + suffix), '/auth/oauth/callback' + suffix)
    assert.equal(viaProxy('/dashboard', web + suffix), web + suffix)
  }
  assert.equal(viaProxy('', web), web)
  assert.equal(viaProxy(redirect, web, 'example.invalid'), web)
  assert.equal(viaProxy(redirect, web, 'localhost:5174', '/api/v1/auth/oauth/github/callback'), web)
  assert.equal(viaProxy(redirect, web + '/other'), web + '/other')
  assert.equal(viaProxy(redirect, undefined), undefined)
})
