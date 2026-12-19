import { apiClient } from './client'
import type { User } from '@/types/api'

export async function getProfile(): Promise<User> {
  const { data } = await apiClient.get<User>('/user/profile')
  return data
}

export async function updateProfile(payload: {
  username?: string
  avatar_url?: string | null
  balance_notify_enabled?: boolean
  balance_notify_threshold?: number | null
}): Promise<User> {
  const { data } = await apiClient.put<User>('/user', payload)
  return data
}

export async function changePassword(
  oldPassword: string,
  newPassword: string
): Promise<{ message: string }> {
  const { data } = await apiClient.put<{ message: string }>('/user/password', {
    old_password: oldPassword,
    new_password: newPassword,
  })
  return data
}

export const userAPI = {
  getProfile,
  updateProfile,
  changePassword,
}
