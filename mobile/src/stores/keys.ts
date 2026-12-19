import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { groupsAPI, keysAPI, usageAPI } from '@/api'
import type {
  ApiKey,
  BatchApiKeyUsageStats,
  CreateApiKeyRequest,
  Group,
  KeyPingResult,
  KeyVisualStatus,
  UpdateApiKeyRequest,
} from '@/types/api'
import { deriveKeyVisualStatus } from '@/utils/format'

const PING_STORAGE_KEY = 'sub2api_mobile_key_pings'

function loadPingCache(): Record<number, KeyPingResult> {
  try {
    const raw = sessionStorage.getItem(PING_STORAGE_KEY)
    return raw ? (JSON.parse(raw) as Record<number, KeyPingResult>) : {}
  } catch {
    return {}
  }
}

export const useKeysStore = defineStore('keys', () => {
  const items = ref<ApiKey[]>([])
  const groups = ref<Group[]>([])
  const usageMap = ref<Record<string, BatchApiKeyUsageStats>>({})
  const pingMap = ref<Record<number, KeyPingResult>>(loadPingCache())
  const loading = ref(false)
  const loaded = ref(false)

  const search = ref('')
  const filter = ref<'all' | KeyVisualStatus>('all')

  const statusCounts = computed(() => {
    const counts = { all: items.value.length, ok: 0, warn: 0, dead: 0 }
    for (const k of items.value) {
      counts[deriveKeyVisualStatus(k)]++
    }
    return counts
  })

  const filteredItems = computed(() => {
    const kw = search.value.trim().toLowerCase()
    return items.value.filter((k) => {
      const vs = deriveKeyVisualStatus(k)
      const matchFilter = filter.value === 'all' || vs === filter.value
      const matchQuery =
        !kw ||
        k.name.toLowerCase().includes(kw) ||
        k.key.toLowerCase().includes(kw) ||
        (k.group?.name || '').toLowerCase().includes(kw)
      return matchFilter && matchQuery
    })
  })

  const activeCount = computed(() => items.value.filter((k) => deriveKeyVisualStatus(k) !== 'dead').length)

  async function fetchKeys(force = false): Promise<void> {
    if (loading.value) return
    if (loaded.value && !force) return
    loading.value = true
    try {
      const res = await keysAPI.list(1, 100)
      items.value = res.items || []
      loaded.value = true
      if (items.value.length) {
        try {
          const batch = await usageAPI.getApiKeysUsage(items.value.map((k) => k.id))
          usageMap.value = batch.stats || {}
        } catch {
          // Optional enrichment
        }
      }
    } finally {
      loading.value = false
    }
  }

  async function fetchGroups(): Promise<Group[]> {
    if (groups.value.length) return groups.value
    try {
      groups.value = await groupsAPI.getAvailable()
      return groups.value
    } catch {
      return []
    }
  }

  async function createKey(payload: CreateApiKeyRequest): Promise<ApiKey> {
    const created = await keysAPI.create(payload)
    items.value.unshift(created)
    return created
  }

  async function updateKey(id: number, updates: UpdateApiKeyRequest): Promise<ApiKey> {
    const updated = await keysAPI.update(id, updates)
    const idx = items.value.findIndex((k) => k.id === id)
    if (idx >= 0) {
      items.value[idx] = { ...items.value[idx], ...updated }
    }
    return updated
  }

  async function toggleKeyStatus(item: ApiKey): Promise<ApiKey> {
    const nextStatus = item.status === 'active' ? 'inactive' : 'active'
    return updateKey(item.id, { status: nextStatus })
  }

  async function deleteKey(id: number): Promise<void> {
    await keysAPI.delete(id)
    items.value = items.value.filter((k) => k.id !== id)
    delete pingMap.value[id]
  }

  function recordPingResult(keyId: number, result: KeyPingResult): void {
    pingMap.value = {
      ...pingMap.value,
      [keyId]: result,
    }
    try {
      sessionStorage.setItem(PING_STORAGE_KEY, JSON.stringify(pingMap.value))
    } catch {
      // ignore storage quota errors
    }
  }

  function reset(): void {
    items.value = []
    groups.value = []
    usageMap.value = {}
    loaded.value = false
  }

  return {
    items,
    groups,
    usageMap,
    pingMap,
    loading,
    loaded,
    search,
    filter,
    statusCounts,
    filteredItems,
    activeCount,
    fetchKeys,
    fetchGroups,
    createKey,
    updateKey,
    toggleKeyStatus,
    deleteKey,
    recordPingResult,
    reset,
  }
})
