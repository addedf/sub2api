import assert from 'node:assert/strict'
import test from 'node:test'
import {
  GOOGLE_CALLBACK, captureGoogleCallback, googleAuthorizationURL, mobileDestination,
  newGoogleFlow, readGoogleFlow, takeGoogleCallback,
} from '../src/utils/googleOAuth.ts'

test('only mobile tabs and their query strings survive the login redirect', () => {
  for (const path of ['/home', '/keys?search=a%2Bb&status=active', '/usage', '/billing', '/profile']) {
    assert.equal(mobileDestination(path), path)
  }
  for (const path of [
    undefined, null, ['/keys'], 'https://example.com/keys', '//example.com', '/\\example.com',
    '/keys/../login', '/keys%2Fother', '/keys#private', '/keys?q=\r\n', '/login', GOOGLE_CALLBACK,
  ]) {
    assert.equal(mobileDestination(path), '/home')
  }
})

test('each flow has a distinct callback, keeps the destination local and expires after ten minutes', (t) => {
  let now = 1_800_000_000_000
  t.mock.method(Date, 'now', () => now)
  const flow = newGoogleFlow('/keys?search=personal')
  const saved = JSON.stringify(flow)
  assert.match(flow.redirect, /^\/auth\/oauth\/callback\?flow=[0-9a-f-]{36}$/i)
  assert.notEqual(newGoogleFlow(flow.destination).redirect, flow.redirect)
  assert.equal(flow.destination, '/keys?search=personal')
  assert.equal(flow.expires, now + 600_000)
  now = flow.expires - 1
  assert.deepEqual(readGoogleFlow(saved), flow)
  now++
  assert.equal(readGoogleFlow(saved), null)
})

test('stored flows must be well formed, time limited and restricted to local destinations', (t) => {
  t.mock.method(Date, 'now', () => 1_800_000_000_000)
  const flow = newGoogleFlow('//example.com')
  assert.equal(flow.destination, '/home')
  const restore = (patch) => readGoogleFlow(JSON.stringify({ ...flow, ...patch }))
  assert.equal(restore({ destination: 'https://example.com' }).destination, '/home')
  for (const raw of [null, '', '{', 'null', '{}', '[]']) assert.equal(readGoogleFlow(raw), null)
  for (const expires of [null, String(flow.expires), 0, flow.expires + 1]) {
    assert.equal(restore({ expires }), null)
  }
  for (const redirect of [
    null, '/keys', GOOGLE_CALLBACK + '?flow=', GOOGLE_CALLBACK + '?flow=invalid',
    GOOGLE_CALLBACK + '?flow=00000000-0000-0000-0000-000000000000',
    flow.redirect + '&extra=1', flow.redirect + '#extra',
  ]) {
    assert.equal(restore({ redirect }), null)
  }
})

const google = 'https://accounts.google.com'
const authorize = google + '/o/oauth2/v2/auth'

test('Google authorization requires a trusted HTTPS endpoint and one nonblank state', () => {
  for (const endpoint of [authorize, google + '/o/oauth2/auth']) {
    const url = endpoint + '?state=test%2Bstate&scope=email'
    assert.equal(googleAuthorizationURL(url, false), url)
  }
  for (const url of [
    '/relative', 'http://accounts.google.com/o/oauth2/v2/auth?state=x',
    'https://accounts.google.com.example.com/o/oauth2/v2/auth?state=x',
    'https://user:password@accounts.google.com/o/oauth2/v2/auth?state=x',
    'https://accounts.google.com:8443/o/oauth2/v2/auth?state=x',
    'blob:' + authorize + '?state=x', google + '/other?state=x',
    authorize, authorize + '?state=', authorize + '?state=%20', authorize + '?state=a&state=b',
  ]) {
    assert.throws(() => googleAuthorizationURL(url, false))
  }
})

test('loopback authorization requires explicit local development mode', () => {
  for (const host of ['localhost', '127.0.0.1']) {
    const url = 'http://' + host + ':8000/authorize?state=test'
    assert.equal(googleAuthorizationURL(url, true), url)
    assert.throws(() => googleAuthorizationURL(url, false))
  }
  assert.throws(() => googleAuthorizationURL('http://localhost.example.com/authorize?state=x', true))
  assert.throws(() => googleAuthorizationURL('http://localhost/authorize', true))
})

function mockBrowser(t, path) {
  const location = new URL(path, 'https://mobile.example.com')
  const replacements = []
  globalThis.location = location
  globalThis.history = {
    replaceState(state, title, url) {
      replacements.push([state, title, url])
      location.href = new URL(url, location).href
    },
  }
  t.after(() => {
    takeGoogleCallback()
    delete globalThis.location
    delete globalThis.history
  })
  return { location, replacements }
}

test('the callback is scrubbed before consumption and its fragment can only be read once', (t) => {
  const values = {
    access_token: 'sample+access', refresh_token: 'sample/refresh', redirect: newGoogleFlow('/keys').redirect,
  }
  const { location, replacements } = mockBrowser(t, GOOGLE_CALLBACK + '?code=unused#' + new URLSearchParams(values))
  captureGoogleCallback()
  assert.deepEqual(replacements, [[null, '', GOOGLE_CALLBACK]])
  assert.equal(location.href, location.origin + GOOGLE_CALLBACK)
  assert.deepEqual(Object.fromEntries(takeGoogleCallback()), values)
  assert.equal(takeGoogleCallback().size, 0)
})

test('a Google error is scrubbed and passed on once for the login view', (t) => {
  const { location } = mockBrowser(t, GOOGLE_CALLBACK + '#error=access_denied')
  captureGoogleCallback()
  assert.equal(location.hash, '')
  assert.equal(takeGoogleCallback().get('error'), 'access_denied')
  assert.equal(takeGoogleCallback().size, 0)
})

test('a pending registration callback clears the query without treating it as a token fragment', (t) => {
  const { location } = mockBrowser(t, GOOGLE_CALLBACK + '?code=unused')
  captureGoogleCallback()
  assert.equal(location.search, '')
  assert.equal(takeGoogleCallback().size, 0)
})

test('other routes keep their own query and fragment untouched', (t) => {
  const { location, replacements } = mockBrowser(t, '/login?redirect=/keys#section')
  const before = location.href
  captureGoogleCallback()
  assert.equal(location.href, before)
  assert.deepEqual(replacements, [])
  assert.equal(takeGoogleCallback().size, 0)
})

test('Go URL.Fragment escapes the redirect a second time but tokens remain opaque', (t) => {
  const flow = newGoogleFlow('/keys')
  const hash = new URLSearchParams({ redirect: encodeURIComponent(flow.redirect), access_token: 'example%2F' })
  mockBrowser(t, GOOGLE_CALLBACK + '#' + hash)
  captureGoogleCallback()
  const params = takeGoogleCallback()
  assert.equal(params.get('redirect'), flow.redirect)
  assert.equal(params.get('access_token'), 'example%2F')
})

test('a malformed escaped marker is rejected and a trailing slash is scrubbed', (t) => {
  const { location } = mockBrowser(t, GOOGLE_CALLBACK + '/#redirect=%252Fbad%25')
  captureGoogleCallback()
  assert.equal(location.hash, '')
  assert.equal(takeGoogleCallback().get('redirect'), '%2Fbad%')
})
