import { apiClient } from './client'
import type { Group } from '@/types/api'

export async function getAvailable(): Promise<Group[]> {
  const { data } = await apiClient.get<Group[]>('/groups/available')
  return Array.isArray(data) ? data : []
}

export async function getUserGroupRates(): Promise<Record<number, number>> {
  const { data } = await apiClient.get<Record<number, number> | null>('/groups/rates')
  return data || {}
}

export const groupsAPI = {
  getAvailable,
  getUserGroupRates,
}
