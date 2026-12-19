import axios from 'axios'
import type { ApiEnvelope } from '@/types/api'
import { getAPIBaseURL } from './url'

const AUTH_TOKEN_KEY = 'auth_token'
const REFRESH_TOKEN_KEY = 'refresh_token'
const TOKEN_EXPIRES_AT_KEY = 'token_expires_at'
const TOKEN_REFRESH_LOCK_NAME = 'sub2api-mobile-auth-token-refresh'

export interface RefreshTokenResponse {
  access_token: string
  refresh_token: string
  expires_in: number
  token_type: string
}

let inFlightRefresh: Promise<RefreshTokenResponse> | null = null

function persistTokenPair(tokens: RefreshTokenResponse): void {
  localStorage.setItem(AUTH_TOKEN_KEY, tokens.access_token)
  localStorage.setItem(TOKEN_EXPIRES_AT_KEY, String(Date.now() + tokens.expires_in * 1000))
  localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refresh_token)
}

async function requestTokenPair(): Promise<RefreshTokenResponse> {
  const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY)
  if (!refreshToken) {
    throw new Error('No refresh token available')
  }

  const response = await axios.post<ApiEnvelope<RefreshTokenResponse>>(
    `${getAPIBaseURL()}/auth/refresh`,
    { refresh_token: refreshToken },
    {
      headers: { 'Content-Type': 'application/json' },
      withCredentials: true,
      timeout: 30000,
    }
  )
  const payload = response.data
  if (!payload || payload.code !== 0 || !payload.data?.access_token) {
    throw new Error(payload?.message || 'Token refresh failed')
  }
  persistTokenPair(payload.data)
  return payload.data
}

export function refreshAuthTokens(): Promise<RefreshTokenResponse> {
  if (inFlightRefresh) return inFlightRefresh

  const run = () => {
    if (typeof navigator !== 'undefined' && navigator.locks) {
      return navigator.locks.request(TOKEN_REFRESH_LOCK_NAME, () => requestTokenPair())
    }
    return requestTokenPair()
  }

  const pending = run()
  inFlightRefresh = pending
  const clear = () => {
    if (inFlightRefresh === pending) inFlightRefresh = null
  }
  void pending.then(clear, clear)
  return pending
}
