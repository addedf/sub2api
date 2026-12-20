<template>
  <AppLayout>
    <div :class="simpleDesktop ? 'channel-browser' : 'contents'">
      <aside v-if="simpleDesktop" class="channel-filters" :aria-label="t('common.filter')">
        <h2 class="text-sm font-semibold">{{ t('common.filter') }}</h2>
        <fieldset class="mt-5">
          <legend>{{ columnLabels.platform }}</legend>
          <div class="flex flex-wrap gap-1.5">
            <button type="button" :aria-pressed="!platform" @click="platform = ''">
              {{ t('common.all') }} <span>{{ channels.length }}</span>
            </button>
            <button v-for="[id, count] in platforms" :key="id" type="button" :aria-pressed="platform === id" @click="platform = id">
              <PlatformIcon :platform="id as GroupPlatform" size="xs" />
              {{ platformLabel(id) }} <span>{{ count }}</span>
            </button>
          </div>
        </fieldset>
        <fieldset class="mt-5 grid gap-1.5">
          <legend>{{ t('dashboard.group') }}</legend>
          <button type="button" :aria-pressed="groupId === null" @click="groupId = null">
            {{ t('keys.allGroups') }} <span>{{ platformChannels.length }}</span>
          </button>
          <button v-for="[id, group] in groups" :key="id" type="button" :aria-pressed="groupId === id" @click="groupId = id">
            <i class="h-1.5 w-1.5 shrink-0 rounded-full" :style="{ background: platformAccentColor(group.platform) }" />
            {{ group.name }} <span>{{ group.count }}</span>
          </button>
        </fieldset>
      </aside>
      <TablePageLayout class="min-w-0">
        <template #filters>
          <div class="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
            <div v-if="simpleDesktop" class="mr-auto self-center text-sm font-semibold" role="status">
              {{ t('availableChannels.title') }} <span class="ml-1 text-gray-500">{{ filteredChannels.length }}</span>
            </div>
            <div class="flex flex-1 flex-wrap items-center gap-3" :class="{ 'justify-end': simpleDesktop }">
              <div class="relative w-full sm:w-80">
                <Icon
                  name="search"
                  size="md"
                  class="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500"
                />
                <input
                  v-model="searchQuery"
                  type="text"
                  :aria-label="t('availableChannels.searchPlaceholder')"
                  :placeholder="t('availableChannels.searchPlaceholder')"
                  class="input pl-10"
                />
              </div>
            </div>

            <div class="flex w-full flex-shrink-0 flex-wrap items-center justify-end gap-3 lg:w-auto">
              <button
                @click="loadChannels"
                :disabled="loading"
                class="btn btn-secondary"
                :title="t('common.refresh', 'Refresh')"
              >
                <Icon name="refresh" size="md" :class="loading ? 'animate-spin' : ''" />
              </button>
            </div>
          </div>
        </template>

        <template #table>
          <AvailableChannelsTable
            :columns="columnLabels"
            :rows="filteredChannels"
            :loading="loading"
            :user-group-rates="userGroupRates"
            pricing-key-prefix="availableChannels.pricing"
            :no-pricing-label="t('availableChannels.noPricing')"
            :no-models-label="t('availableChannels.noModels')"
            :empty-label="t('availableChannels.empty')"
          />
        </template>
      </TablePageLayout>
    </div>
  </AppLayout>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import AppLayout from '@/components/layout/AppLayout.vue'
import TablePageLayout from '@/components/layout/TablePageLayout.vue'
import { useSimpleDesktop } from '@/composables/useSimpleDesktop'
import PlatformIcon from '@/components/common/PlatformIcon.vue'
import type { GroupPlatform } from '@/types'
import { platformAccentColor, platformLabel } from '@/utils/platformColors'
import Icon from '@/components/icons/Icon.vue'
import AvailableChannelsTable from '@/components/channels/AvailableChannelsTable.vue'
import userChannelsAPI, { type UserAvailableChannel } from '@/api/channels'
import userGroupsAPI from '@/api/groups'
import { useAppStore } from '@/stores/app'
import { extractApiErrorMessage } from '@/utils/apiError'

const { t } = useI18n()
const appStore = useAppStore()

const channels = ref<UserAvailableChannel[]>([])
const userGroupRates = ref<Record<number, number>>({})
const loading = ref(false)
const searchQuery = ref('')
const simpleDesktop = useSimpleDesktop()
const platform = ref('')
const groupId = ref<number | null>(null)

const platforms = computed(() => {
  const counts = new Map<string, number>()
  for (const channel of channels.value) {
    for (const section of channel.platforms) {
      counts.set(section.platform, (counts.get(section.platform) ?? 0) + 1)
    }
  }
  return counts
})

const platformChannels = computed(() => {
  if (!simpleDesktop.value || !platform.value) return channels.value
  return channels.value.map(ch => ({
    ...ch, platforms: ch.platforms.filter(section => section.platform === platform.value)
  })).filter(ch => ch.platforms.length)
})

const groups = computed(() => {
  const options = new Map<number, { name: string; platform: string; count: number }>()
  for (const ch of platformChannels.value) {
    for (const section of ch.platforms) {
      for (const g of section.groups) {
        options.set(g.id, { name: g.name, platform: g.platform, count: (options.get(g.id)?.count ?? 0) + 1 })
      }
    }
  }
  return options
})

watch(platforms, options => { if (!options.has(platform.value)) platform.value = '' })
watch(groups, options => { if (groupId.value !== null && !options.has(groupId.value)) groupId.value = null })

const columnLabels = computed(() => ({
  name: t('availableChannels.columns.name'),
  description: t('availableChannels.columns.description'),
  platform: t('availableChannels.columns.platform'),
  groups: t('availableChannels.columns.groups'),
  supportedModels: t('availableChannels.columns.supportedModels'),
}))

/**
 * 搜索过滤：
 * - 命中渠道名/描述 → 整个渠道（所有 platforms）都保留
 * - 否则按 platform/group/model 维度在 sections 里过滤，保留有匹配的 section
 * - 所有 sections 都不匹配时，渠道本身被过滤掉
 */
const filteredChannels = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  let results = platformChannels.value
  if (simpleDesktop.value && groupId.value !== null) {
    results = results.map(ch => ({
      ...ch,
      platforms: ch.platforms
        .map(section => ({ ...section, groups: section.groups.filter(g => g.id === groupId.value) }))
        .filter(section => section.groups.length)
    })).filter(ch => ch.platforms.length)
  }
  if (!q) return results
  return results
    .map((ch) => {
      const nameHit = ch.name.toLowerCase().includes(q)
      const descHit = (ch.description || '').toLowerCase().includes(q)
      if (nameHit || descHit) return ch
      const matchingSections = ch.platforms.filter(
        (p) =>
          p.platform.toLowerCase().includes(q) ||
          p.groups.some((g) => g.name.toLowerCase().includes(q)) ||
          p.supported_models.some((m) => m.name.toLowerCase().includes(q)),
      )
      if (matchingSections.length === 0) return null
      return { ...ch, platforms: matchingSections }
    })
    .filter((ch): ch is UserAvailableChannel => ch !== null)
})

async function loadChannels() {
  loading.value = true
  try {
    // 渠道列表和用户专属倍率并发拉取。专属倍率失败不阻塞渠道展示——
    // 失败时只是无法渲染专属倍率角标，降级为仅显示默认倍率。
    const [list, rates] = await Promise.all([
      userChannelsAPI.getAvailable(),
      userGroupsAPI.getUserGroupRates().catch((err: unknown) => {
        console.error('Failed to load user group rates:', err)
        return {} as Record<number, number>
      }),
    ])
    channels.value = list
    userGroupRates.value = rates
  } catch (err: unknown) {
    appStore.showError(extractApiErrorMessage(err, t('common.error')))
  } finally {
    loading.value = false
  }
}

onMounted(loadChannels)
</script>

<style scoped>
.channel-browser {
  display: grid;
  grid-template-columns: clamp(200px, 16vw, 268px) minmax(0, 1fr);
  gap: 18px;
}
.channel-filters {
  min-width: 0;
  padding: 16px;
  align-self: start;
  border: 1px solid var(--signal-line);
  border-radius: 16px;
  color: var(--signal-text);
  background: var(--signal-surface);
  box-shadow: var(--simple-shadow);
}
.channel-filters fieldset { min-width: 0; }
.channel-filters legend { margin-bottom: 8px; font-size: 12px; font-weight: 600; color: var(--signal-muted); }
.channel-filters button {
  display: flex;
  gap: 6px;
  padding: 5px 8px;
  align-items: center;
  border: 1px solid var(--signal-line);
  border-radius: 8px;
  color: var(--signal-muted);
  font-size: 12px;
  text-align: left;
  overflow-wrap: anywhere;
}
.channel-filters button span { margin-left: auto; font-variant-numeric: tabular-nums; }
.channel-filters button:hover { background: var(--simple-soft); }
.channel-filters button[aria-pressed="true"] {
  background: var(--signal-nav-active);
  color: var(--signal-accent);
  border-color: color-mix(in srgb, var(--signal-accent) 48%, transparent);
}
.channel-browser :deep(.table-page-layout) { height: auto; gap: 14px; }
.channel-browser :deep(.card.table-scroll-container) {
  height: auto;
  background: transparent;
  border: none;
  border-radius: 0;
  box-shadow: none;
  overflow: visible;
}
.channel-browser :deep(.table-scroll-container .table-wrapper) { overflow: visible; scrollbar-gutter: auto; }
</style>
