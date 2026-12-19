export const GOOGLE_CALLBACK = '/auth/oauth/callback'
export const GOOGLE_FLOW_KEY = 'mobile_google_oauth'
const MOBILE_FLOW = /^\/auth\/oauth\/callback\?flow=[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/
const FLOW_TTL = 10 * 60 * 1000

export function mobileDestination(value: unknown): string {
  if (typeof value !== 'string' || /[\\\r\n]/.test(value)) return '/home'
  return /^\/(home|keys|usage|billing|profile)(?:\?[^#]*)?$/.test(value) ? value : '/home'
}

export function newGoogleFlow(destination: unknown) {
  // The backend echoes redirect on both the token and pending-registration paths.
  // Keep the actual destination in this tab, outside the provider's response.
  return {
    redirect: GOOGLE_CALLBACK + '?flow=' + crypto.randomUUID(),
    destination: mobileDestination(destination),
    expires: Date.now() + FLOW_TTL,
  }
}

export function readGoogleFlow(raw: string | null): ReturnType<typeof newGoogleFlow> | null {
  if (!raw) return null
  try {
    const flow = JSON.parse(raw)
    const now = Date.now()
    if (!Number.isFinite(flow?.expires) || flow.expires <= now || flow.expires > now + FLOW_TTL) return null
    if (typeof flow.redirect !== 'string' || !MOBILE_FLOW.test(flow.redirect)) return null
    return { redirect: flow.redirect, destination: mobileDestination(flow.destination), expires: flow.expires }
  } catch {
    return null
  }
}

export function googleAuthorizationURL(raw: string, allowLocal: boolean): string {
  const url = new URL(raw)
  const google = url.protocol === 'https:' && url.host === 'accounts.google.com'
    && ['/o/oauth2/v2/auth', '/o/oauth2/auth'].includes(url.pathname)
  const states = url.searchParams.getAll('state')
  const local = allowLocal && url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname)
  if ((!google && !local) || url.username || url.password || states.length !== 1 || !states[0].trim()) {
    throw new Error('Google 授权地址无效')
  }
  return url.href
}

// Capture once before Vue Router records the URL in history or resolves the view.
let fragment = ''
export function captureGoogleCallback() {
  if (location.pathname.toLowerCase().replace(/\/$/, '') !== GOOGLE_CALLBACK) return
  fragment = location.hash.slice(1)
  history.replaceState(null, '', GOOGLE_CALLBACK)
}

export function takeGoogleCallback() {
  const params = new URLSearchParams(fragment)
  fragment = ''
  // Go puts url.Values.Encode() into URL.Fragment, so URL.String() escapes
  // the percent signs again. Decode only the expected flow marker, once.
  const redirect = params.get('redirect')
  if (redirect?.startsWith('%2F')) {
    try {
      const decoded = decodeURIComponent(redirect)
      if (MOBILE_FLOW.test(decoded)) params.set('redirect', decoded)
    } catch {
      // Malformed redirects cannot match the originating tab.
    }
  }
  return params
}
