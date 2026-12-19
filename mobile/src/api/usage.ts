import { apiClient } from './client'
import type {
  BatchApiKeysUsageResponse,
  PaginatedResponse,
  TrendResponse,
  UsageDashboardSnapshotV2Response,
  UsageLog,
  UserDashboardStats,
} from '@/types/api'

export async function getDashboardStats(): Promise<UserDashboardStats> {
  const { data } = await apiClient.get<UserDashboardStats>('/usage/dashboard/stats')
  return data
}

export async function getDashboardTrend(params?: {
  start_date?: string
  end_date?: string
  granularity?: 'day' | 'hour'
}): Promise<TrendResponse> {
  const { data } = await apiClient.get<TrendResponse>('/usage/dashboard/trend', { params })
  return data
}

export async function getDashboardSnapshotV2(params?: {
  start_date?: string
  end_date?: string
  granularity?: 'day' | 'hour'
  include_trend?: boolean
  include_model_stats?: boolean
  include_group_stats?: boolean
}): Promise<UsageDashboardSnapshotV2Response> {
  const { data } = await apiClient.get<UsageDashboardSnapshotV2Response>(
    '/usage/dashboard/snapshot-v2',
    { params }
  )
  return data
}

export async function listLogs(params?: {
  page?: number
  page_size?: number
  start_date?: string
  end_date?: string
  api_key_id?: number
}): Promise<PaginatedResponse<UsageLog>> {
  const { data } = await apiClient.get<PaginatedResponse<UsageLog>>('/usage', {
    params: { page: 1, page_size: 20, ...params },
  })
  return data
}

export async function getApiKeysUsage(
  apiKeyIds: number[],
  options?: { start_date?: string; end_date?: string }
): Promise<BatchApiKeysUsageResponse> {
  if (!apiKeyIds.length) return { stats: {} }
  const { data } = await apiClient.post<BatchApiKeysUsageResponse>(
    '/usage/dashboard/api-keys-usage',
    {
      api_key_ids: apiKeyIds,
      start_date: options?.start_date,
      end_date: options?.end_date,
    }
  )
  return data
}

export const usageAPI = {
  getDashboardStats,
  getDashboardTrend,
  getDashboardSnapshotV2,
  listLogs,
  getApiKeysUsage,
}
