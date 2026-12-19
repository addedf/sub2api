import type { ApiKey, KeyVisualStatus } from '@/types/api'

export function formatMoney(value: number | null | undefined, decimals = 2): string {
  const num = Number(value ?? 0)
  if (!Number.isFinite(num)) return (0).toFixed(decimals)
  return num.toLocaleString('zh-CN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
}

export function formatCompactTokens(tokens: number | null | undefined): { value: number; unit: string; decimals: number } {
  const n = Number(tokens ?? 0)
  if (!Number.isFinite(n) || n <= 0) return { value: 0, unit: '', decimals: 0 }
  if (n >= 100_000_000) return { value: +(n / 100_000_000).toFixed(2), unit: '亿', decimals: 2 }
  if (n >= 10_000) return { value: +(n / 10_000).toFixed(1), unit: '万', decimals: 1 }
  return { value: Math.round(n), unit: '', decimals: 0 }
}

export function formatShortTokens(n: number | null | undefined): string {
  const val = Number(n ?? 0)
  if (!Number.isFinite(val) || val <= 0) return '0'
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}M`
  if (val >= 1_000) return `${(val / 1_000).toFixed(1)}k`
  return String(Math.round(val))
}

export function maskApiKey(key: string): string {
  if (!key) return 'sk-••••••••'
  if (key.length <= 14) return `${key.slice(0, 4)}••••${key.slice(-3)}`
  return `${key.slice(0, 8)}••••••••${key.slice(-4)}`
}

export function deriveKeyVisualStatus(item: ApiKey): KeyVisualStatus {
  if (item.status === 'inactive' || item.status === 'expired' || item.status === 'quota_exhausted') {
    return 'dead'
  }
  if (item.expires_at) {
    const msLeft = new Date(item.expires_at).getTime() - Date.now()
    if (msLeft <= 0) return 'dead'
    if (msLeft <= 7 * 24 * 3600 * 1000) return 'warn'
  }
  if (item.quota > 0 && item.quota_used / item.quota >= 0.85) {
    return 'warn'
  }
  return 'ok'
}

export function formatKeyExpiry(item: ApiKey): string {
  if (item.status === 'inactive') return '已停用'
  if (item.status === 'expired') return '已过期'
  if (item.status === 'quota_exhausted') return '额度已耗尽'
  if (!item.expires_at) return '长期有效'
  const diffDays = Math.ceil((new Date(item.expires_at).getTime() - Date.now()) / (24 * 3600 * 1000))
  if (diffDays <= 0) return '已过期'
  if (diffDays <= 7) return `剩 ${diffDays} 天`
  return item.expires_at.slice(0, 10)
}

export function formatDateTime(iso?: string | null): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  const pad = (v: number) => String(v).padStart(2, '0')
  const now = new Date()
  const isToday =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  if (isToday) {
    return `今天 ${pad(d.getHours())}:${pad(d.getMinutes())}`
  }
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function formatYMD(d: Date): string {
  const pad = (v: number) => String(v).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function getDateRange(days: number): { start_date: string; end_date: string } {
  const end = new Date()
  const start = new Date()
  start.setDate(end.getDate() - Math.max(0, days - 1))
  return {
    start_date: formatYMD(start),
    end_date: formatYMD(end),
  }
}

export function getGreetingByHour(): string {
  const h = new Date().getHours()
  if (h < 6) return '夜深了'
  if (h < 12) return '早上好'
  if (h < 14) return '中午好'
  if (h < 18) return '下午好'
  return '晚上好'
}

export function groupBadgeTone(name?: string, platform?: string): 'coral' | 'pink' | 'blue' | 'mint' {
  const s = `${name || ''} ${platform || ''}`.toLowerCase()
  if (s.includes('claude') || s.includes('anthropic')) return 'coral'
  if (s.includes('gemini') || s.includes('google')) return 'pink'
  if (s.includes('openai') || s.includes('gpt') || s.includes('codex')) return 'blue'
  return 'mint'
}
