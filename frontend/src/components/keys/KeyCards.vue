<template>
  <div v-if="loading" class="key-cards" role="status" :aria-label="t('common.loading')">
    <div v-for="n in 4" :key="n" class="card h-80 motion-safe:animate-pulse" aria-hidden="true" />
  </div>
  <div v-else-if="!data.length" class="card"><slot name="empty" /></div>
  <div v-else class="key-cards">
    <article
      v-for="row in data"
      :key="row.id"
      class="card key-card"
      :class="{ 'key-card-selected': selectedKeys.includes(row.id) }"
    >
      <header class="flex min-w-0 items-center gap-2">
        <input
          type="checkbox"
          class="h-4 w-4 shrink-0"
          :aria-label="selectionLabel(row)"
          :checked="selectedKeys.includes(row.id)"
          :disabled="!row.key"
          @change="toggle(row.id, ($event.target as HTMLInputElement).checked)"
        />
        <h2 class="min-w-0 flex-1 text-base font-semibold" :title="row.name">
          <slot name="cell-name" :row="row" :value="row.name" />
        </h2>
        <span v-if="visible.has('id')" class="key-card-id">
          <slot name="cell-id" :row="row" :value="row.id" />
        </span>
        <slot v-if="visible.has('status')" name="cell-status" :row="row" :value="row.status" />
      </header>
      <div v-if="visible.has('key')" class="key-card-code">
        <span class="font-medium">{{ t('keys.apiKey') }}</span>
        <slot name="cell-key" :row="row" :value="row.key" />
      </div>
      <dl v-if="metrics.length" class="key-card-metrics">
        <div v-for="column in metrics" :key="column.key" :class="'key-metric-' + column.key">
          <dt :class="{ 'sr-only': column.key === 'usage' }">{{ column.label }}</dt>
          <dd>
            <slot :name="'cell-' + column.key" :row="row" :value="row[column.key as keyof ApiKey]" />
          </dd>
        </div>
      </dl>
      <footer class="mt-auto space-y-2">
        <slot v-if="visible.has('group')" name="cell-group" :row="row" />
        <slot name="cell-actions" :row="row" />
      </footer>
    </article>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { ApiKey } from '@/types'
import type { Column } from '@/components/common/types'

// The same cell slots render both views. Avoid forwarding table-only attributes to the DOM.
defineOptions({ inheritAttrs: false })
const props = defineProps<{
  columns: Column[]
  data: ApiKey[]
  loading: boolean
  selectedKeys: number[]
  selectionLabel: (row: ApiKey) => string
}>()
const emit = defineEmits<{ 'update:selectedKeys': [ids: number[]] }>()
const { t } = useI18n()
const visible = computed(() => new Set(props.columns.map(column => column.key)))
const fields = ['usage', 'rate_limit', 'current_concurrency', 'expires_at', 'last_used_at', 'created_at', 'last_used_ip']
const metrics = computed(() => fields.flatMap(field => props.columns.filter(column => column.key === field)))

function toggle(id: number, selected: boolean) {
  emit('update:selectedKeys', selected ? [...props.selectedKeys, id] : props.selectedKeys.filter(key => key !== id))
}
</script>
