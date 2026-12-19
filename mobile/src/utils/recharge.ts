import type { CheckoutInfoResponse } from '@/types/api'

const methodLabels: Record<string, string> = {
  alipay: '支付宝',
  alipay_direct: '支付宝',
  wxpay: '微信支付',
  wxpay_direct: '微信支付',
  stripe: 'Stripe',
  easypay: '易支付',
  bepusdt: 'USDT',
}

export function rechargeMethods(enabled: boolean | undefined, info: CheckoutInfoResponse | null) {
  if (enabled !== true || !info || info.balance_disabled) return []

  // checkout-info already groups enabled providers. MethodLimits omits available.
  return Object.entries(info.methods || {})
    .filter(([key, method]) => key.trim() && method && method.available !== false)
    .map(([key, method]) => ({ key, label: method.display_name || methodLabels[key] || key }))
}

export function rechargeAmount(preset: number, custom: string | number, badInput: boolean) {
  if (badInput) return null
  if (String(custom).trim() === '') return preset
  const amount = Number(custom)
  return Number.isSafeInteger(amount) && amount > 0 ? amount : null
}
