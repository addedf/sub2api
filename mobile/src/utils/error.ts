export interface StructuredApiError {
  status?: number
  code?: string | number
  message?: string
  reason?: string
}

const KNOWN_ERROR_MAP: Array<[RegExp, string]> = [
  [/network error/i, '网络连接异常，请检查后端服务或网络状态'],
  [/timeout/i, '请求超时，请稍后重试'],
  [/registration.*disabled/i, '当前站点暂未开放新用户注册，请在后台开启「开放注册」或直接登录'],
  [/email service not configured/i, '站点尚未配置邮箱发信服务（SMTP），请先配置或在后台关闭邮箱验证'],
  [/invalid credentials|wrong password|invalid email or password/i, '邮箱或密码不正确，请核对后重试'],
  [/user already exists|email already/i, '该邮箱已被注册，请直接登录'],
  [/invalid verify code|verification code/i, '邮箱验证码无效或已过期'],
  [/session expired|token.*expired|unauthorized/i, '登录状态已过期，请重新登录'],
  [/redeem.*not found|invalid.*code/i, '兑换码无效或已被使用'],
  [/insufficient balance/i, '当前余额不足，请先充值'],
  [/too many requests|rate limit/i, '操作过于频繁，请稍后再试'],
]

export function getErrorMessage(err: unknown, fallback = '操作失败，请稍后重试'): string {
  if (!err) return fallback
  if (typeof err === 'string') return mapFriendlyMessage(err)
  const obj = err as StructuredApiError
  const raw = obj.message || (err instanceof Error ? err.message : '')
  if (!raw) return fallback
  return mapFriendlyMessage(raw)
}

function mapFriendlyMessage(raw: string): string {
  for (const [pattern, zh] of KNOWN_ERROR_MAP) {
    if (pattern.test(raw)) return zh
  }
  return raw
}
