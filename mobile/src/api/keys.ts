import { apiClient } from './client'
import type {
  ApiKey,
  CreateApiKeyRequest,
  PaginatedResponse,
  UpdateApiKeyRequest,
} from '@/types/api'

export async function list(
  page = 1,
  pageSize = 50,
  filters?: {
    search?: string
    status?: string
    group_id?: number | string
  }
): Promise<PaginatedResponse<ApiKey>> {
  const { data } = await apiClient.get<PaginatedResponse<ApiKey>>('/keys', {
    params: { page, page_size: pageSize, ...filters },
  })
  return data
}

export async function getById(id: number): Promise<ApiKey> {
  const { data } = await apiClient.get<ApiKey>(`/keys/${id}`)
  return data
}

export async function create(payload: CreateApiKeyRequest): Promise<ApiKey> {
  const body: CreateApiKeyRequest = {
    name: payload.name,
    concurrency_limit: payload.concurrency_limit ?? 0,
  }
  if (payload.group_id !== undefined) body.group_id = payload.group_id
  if (payload.quota !== undefined && payload.quota > 0) body.quota = payload.quota
  if (payload.expires_in_days !== undefined && payload.expires_in_days > 0) {
    body.expires_in_days = payload.expires_in_days
  }
  const { data } = await apiClient.post<ApiKey>('/keys', body)
  return data
}

export async function update(id: number, updates: UpdateApiKeyRequest): Promise<ApiKey> {
  const { data } = await apiClient.put<ApiKey>(`/keys/${id}`, updates)
  return data
}

export async function remove(id: number): Promise<{ message: string }> {
  const { data } = await apiClient.delete<{ message: string }>(`/keys/${id}`)
  return data
}

export async function toggleStatus(id: number, status: 'active' | 'inactive'): Promise<ApiKey> {
  return update(id, { status })
}

export const keysAPI = {
  list,
  getById,
  create,
  update,
  delete: remove,
  toggleStatus,
}
