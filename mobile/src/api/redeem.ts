import { apiClient } from './client'
import type { PaginatedResponse, RedeemHistoryItem, RedeemResult } from '@/types/api'

export async function redeem(code: string): Promise<RedeemResult> {
  const { data } = await apiClient.post<RedeemResult>('/redeem', { code })
  return data
}

export async function getHistory(
  page = 1,
  pageSize = 20
): Promise<PaginatedResponse<RedeemHistoryItem>> {
  const { data } = await apiClient.get<PaginatedResponse<RedeemHistoryItem>>('/redeem/history', {
    params: { page, page_size: pageSize },
  })
  return data
}

export const redeemAPI = {
  redeem,
  getHistory,
}
