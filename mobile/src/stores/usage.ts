import { defineStore } from 'pinia'
import { ref } from 'vue'
import { announcementsAPI, usageAPI } from '@/api'
import type {
  ModelStat,
  TrendDataPoint,
  UsageLog,
  UserAnnouncement,
  UserDashboardStats,
} from '@/types/api'
import { getDateRange } from '@/utils/format'

export type UsagePeriod = 'today' | '7d' | '30d'

export const useUsageStore = defineStore('usage', () => {
  const stats = ref<UserDashboardStats | null>(null)
  const trend7d = ref<TrendDataPoint[]>([])
  const announcements = ref<UserAnnouncement[]>([])
  const loadingHome = ref(false)

  const period = ref<UsagePeriod>('today')
  const snapshotTrend = ref<TrendDataPoint[]>([])
  const modelStats = ref<ModelStat[]>([])
  const logs = ref<UsageLog[]>([])
  const loadingUsage = ref(false)

  async function fetchHomeDashboard(): Promise<void> {
    loadingHome.value = true
    try {
      const range7d = getDateRange(7)
      const [statsRes, trendRes, annRes] = await Promise.allSettled([
        usageAPI.getDashboardStats(),
        usageAPI.getDashboardTrend({ ...range7d, granularity: 'day' }),
        announcementsAPI.list(false),
      ])

      if (statsRes.status === 'fulfilled') stats.value = statsRes.value
      if (trendRes.status === 'fulfilled') trend7d.value = trendRes.value.trend || []
      if (annRes.status === 'fulfilled') announcements.value = annRes.value || []
    } finally {
      loadingHome.value = false
    }
  }

  async function fetchUsageView(targetPeriod: UsagePeriod = period.value): Promise<void> {
    period.value = targetPeriod
    loadingUsage.value = true
    try {
      const days = targetPeriod === 'today' ? 1 : targetPeriod === '7d' ? 7 : 30
      const range = getDateRange(days)
      const granularity = targetPeriod === 'today' ? 'hour' : 'day'

      const [snapRes, logsRes, statsRes] = await Promise.allSettled([
        usageAPI.getDashboardSnapshotV2({
          ...range,
          granularity,
          include_trend: true,
          include_model_stats: true,
        }),
        usageAPI.listLogs({
          ...range,
          page: 1,
          page_size: 20,
        }),
        stats.value ? Promise.resolve(stats.value) : usageAPI.getDashboardStats(),
      ])

      if (snapRes.status === 'fulfilled') {
        snapshotTrend.value = snapRes.value.trend || []
        modelStats.value = snapRes.value.models || []
      }
      if (logsRes.status === 'fulfilled') {
        logs.value = logsRes.value.items || []
      }
      if (statsRes.status === 'fulfilled' && statsRes.value) {
        stats.value = statsRes.value
      }
    } finally {
      loadingUsage.value = false
    }
  }

  async function markAnnouncementRead(id: number): Promise<void> {
    try {
      await announcementsAPI.markRead(id)
      const target = announcements.value.find((a) => a.id === id)
      if (target) target.read_at = new Date().toISOString()
    } catch {
      // ignore non-critical mark-read error
    }
  }

  function reset(): void {
    stats.value = null
    trend7d.value = []
    announcements.value = []
    snapshotTrend.value = []
    modelStats.value = []
    logs.value = []
  }

  return {
    stats,
    trend7d,
    announcements,
    loadingHome,
    period,
    snapshotTrend,
    modelStats,
    logs,
    loadingUsage,
    fetchHomeDashboard,
    fetchUsageView,
    markAnnouncementRead,
    reset,
  }
})
