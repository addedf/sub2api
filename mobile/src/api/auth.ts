import { apiClient, clearStoredAuth } from './client'
import { getAPIBaseURL } from './url'
import type {
  AuthResponse,
  ForgotPasswordRequest,
  ForgotPasswordResponse,
  LoginRequest,
  LoginResponse,
  OAuthLoginStartResponse,
  GoogleRegistration,
  OAuthTokens,
  PublicSettings,
  RegisterRequest,
  SendVerifyCodeRequest,
  SendVerifyCodeResponse,
  TotpLogin2FARequest,
  TotpLoginResponse,
  User,
} from '@/types/api'

export function isTotp2FARequired(response: LoginResponse): response is TotpLoginResponse {
  return 'requires_2fa' in response && response.requires_2fa === true
}

export function persistAuthResponse(data: AuthResponse): void {
  localStorage.setItem('auth_token', data.access_token)
  if (data.refresh_token) {
    localStorage.setItem('refresh_token', data.refresh_token)
  }
  if (data.expires_in) {
    localStorage.setItem('token_expires_at', String(Date.now() + data.expires_in * 1000))
  }
  if (data.user) {
    localStorage.setItem('auth_user', JSON.stringify(data.user))
  }
}

export function getStoredToken(): string | null {
  return localStorage.getItem('auth_token')
}

export function getStoredUser(): User | null {
  const raw = localStorage.getItem('auth_user')
  if (!raw) return null
  try {
    return JSON.parse(raw) as User
  } catch {
    return null
  }
}

export async function login(credentials: LoginRequest): Promise<LoginResponse> {
  const { data } = await apiClient.post<LoginResponse>('/auth/login', credentials)
  if (!isTotp2FARequired(data)) {
    persistAuthResponse(data)
  }
  return data
}

export async function login2FA(payload: TotpLogin2FARequest): Promise<AuthResponse> {
  const { data } = await apiClient.post<AuthResponse>('/auth/login/2fa', payload)
  persistAuthResponse(data)
  return data
}

export async function sendVerifyCode(payload: SendVerifyCodeRequest): Promise<SendVerifyCodeResponse> {
  const { data } = await apiClient.post<SendVerifyCodeResponse>('/auth/send-verify-code', payload)
  return data
}

export async function register(payload: RegisterRequest): Promise<AuthResponse> {
  const { data } = await apiClient.post<AuthResponse>('/auth/register', payload)
  persistAuthResponse(data)
  return data
}

export async function forgotPassword(payload: ForgotPasswordRequest): Promise<ForgotPasswordResponse> {
  const { data } = await apiClient.post<ForgotPasswordResponse>('/auth/forgot-password', payload)
  return data
}

export async function getPublicSettings(): Promise<PublicSettings> {
  const { data } = await apiClient.get<PublicSettings>('/settings/public')
  return data
}

export async function startGoogleOAuth(redirect: string): Promise<string> {
  const { data } = await apiClient.post<OAuthLoginStartResponse>(
    '/auth/oauth/google/start', {}, { params: { redirect } }
  )
  return data.authorize_url
}

export async function exchangeGoogleRegistration(): Promise<GoogleRegistration> {
  const { data } = await apiClient.post<GoogleRegistration>('/auth/oauth/pending/exchange', {})
  return data
}

export async function completeGoogleRegistration(password: string, invitationCode?: string) {
  const { data } = await apiClient.post<OAuthTokens>('/auth/oauth/google/complete-registration', {
    password,
    invitation_code: invitationCode,
  })
  return data
}

export async function verifyOAuthSession(tokens: OAuthTokens): Promise<User> {
  if (!tokens.access_token?.trim() || getStoredToken()) throw new Error('登录状态已改变，请重试')
  const { data } = await apiClient.get<User>('/user/profile', {
    headers: { Authorization: 'Bearer ' + tokens.access_token },
  })
  if (!data?.id || getStoredToken()) throw new Error('无法确认当前登录账号')
  clearStoredAuth()
  persistAuthResponse({ ...tokens, user: data })
  return data
}

export function resolveWeChatOAuthMode(): 'open' | 'mp' {
  if (typeof navigator === 'undefined') return 'open'
  return /MicroMessenger/i.test(navigator.userAgent) ? 'mp' : 'open'
}

export function buildWeChatOAuthStartURL(redirectPath = '/home'): string {
  const base = getAPIBaseURL().replace(/\/$/, '')
  const params = new URLSearchParams({
    mode: resolveWeChatOAuthMode(),
    redirect: redirectPath,
  })
  return `${base}/auth/oauth/wechat/start?${params.toString()}`
}

export async function startWeChatOAuth(redirectPath = '/home'): Promise<string> {
  const mode = resolveWeChatOAuthMode()
  try {
    const { data } = await apiClient.post<OAuthLoginStartResponse>(
      '/auth/oauth/wechat/start',
      {},
      { params: { mode, redirect: redirectPath } }
    )
    if (data?.authorize_url) {
      return data.authorize_url
    }
  } catch {
    // Fallback to standard GET redirect endpoint supported by sub2api backend
  }
  return buildWeChatOAuthStartURL(redirectPath)
}

export async function logout(): Promise<void> {
  const refreshToken = localStorage.getItem('refresh_token')
  if (refreshToken) {
    try {
      await apiClient.post('/auth/logout', { refresh_token: refreshToken })
    } catch {
      // Clear local session regardless of network errors
    }
  }
  clearStoredAuth()
}

export const authAPI = {
  login,
  login2FA,
  isTotp2FARequired,
  sendVerifyCode,
  register,
  forgotPassword,
  getPublicSettings,
  startGoogleOAuth,
  exchangeGoogleRegistration,
  completeGoogleRegistration,
  verifyOAuthSession,
  buildWeChatOAuthStartURL,
  startWeChatOAuth,
  logout,
  getStoredToken,
  getStoredUser,
}
