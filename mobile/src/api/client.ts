import axios, {
  type AxiosError,
  type AxiosInstance,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios'
import type { ApiEnvelope } from '@/types/api'
import { getAPIBaseURL } from './url'
import { USER_UI_REQUEST_HEADER, shouldMarkUserUIRequest } from './userUIRequest'
import { refreshAuthTokens } from './tokenRefresh'

export const apiClient: AxiosInstance = axios.create({
  baseURL: getAPIBaseURL(),
  withCredentials: true,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
})

function getUserTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Shanghai'
  } catch {
    return 'Asia/Shanghai'
  }
}

export function clearStoredAuth(): void {
  localStorage.removeItem('auth_token')
  localStorage.removeItem('refresh_token')
  localStorage.removeItem('auth_user')
  localStorage.removeItem('token_expires_at')
}

apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const requestURL = String(config.url || '')

    const token = localStorage.getItem('auth_token')
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`
    }

    if (config.headers) {
      config.headers['Accept-Language'] = 'zh-CN'
      if (shouldMarkUserUIRequest(requestURL)) {
        config.headers[USER_UI_REQUEST_HEADER] = '1'
      }
    }

    if (config.method?.toLowerCase() === 'get') {
      if (!config.params) config.params = {}
      if (typeof config.params === 'object' && !('timezone' in config.params)) {
        ;(config.params as Record<string, unknown>).timezone = getUserTimezone()
      }
    }

    return config
  },
  (error) => Promise.reject(error)
)

apiClient.interceptors.response.use(
  (response: AxiosResponse) => {
    const body = response.data as ApiEnvelope<unknown>
    if (body && typeof body === 'object' && 'code' in body) {
      if (body.code === 0) {
        response.data = body.data
      } else {
        return Promise.reject({
          status: response.status,
          code: body.code,
          message: body.message || '接口请求失败',
          reason: body.reason,
          metadata: body.metadata,
        })
      }
    }
    return response
  },
  async (error: AxiosError<ApiEnvelope<unknown>>) => {
    if (error.code === 'ERR_CANCELED' || axios.isCancel(error)) {
      return Promise.reject(error)
    }

    const originalRequest = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined

    if (error.response) {
      const { status, data } = error.response
      const url = String(originalRequest?.url || '')
      const apiData = (typeof data === 'object' && data !== null ? data : {}) as Record<string, unknown>

      if (status === 401 && originalRequest && !originalRequest._retry) {
        const refreshToken = localStorage.getItem('refresh_token')
        const isAuthEndpoint =
          url.includes('/auth/login') ||
          url.startsWith('/auth/oauth/') ||
          url.includes('/auth/register') ||
          url.includes('/auth/refresh')

        if (refreshToken && !isAuthEndpoint) {
          originalRequest._retry = true
          try {
            const tokens = await refreshAuthTokens()
            if (originalRequest.headers) {
              originalRequest.headers.Authorization = `Bearer ${tokens.access_token}`
            }
            return apiClient(originalRequest)
          } catch {
            clearStoredAuth()
            sessionStorage.setItem('auth_expired', '1')
            if (!window.location.pathname.includes('/login')) {
              window.location.href = '/login'
            }
            return Promise.reject({
              status: 401,
              code: 'TOKEN_REFRESH_FAILED',
              message: '登录状态已过期，请重新登录',
            })
          }
        }

        if (!isAuthEndpoint) {
          clearStoredAuth()
          sessionStorage.setItem('auth_expired', '1')
          if (!window.location.pathname.includes('/login')) {
            window.location.href = '/login'
          }
        }
      }

      return Promise.reject({
        status,
        code: apiData.code,
        reason: apiData.reason,
        message: String(apiData.message || apiData.detail || error.message || '请求失败'),
        metadata: apiData.metadata,
      })
    }

    return Promise.reject({
      status: 0,
      code: error.code || 'ERR_NETWORK',
      message: '网络连接异常，请检查后端服务是否已启动',
    })
  }
)

export default apiClient
