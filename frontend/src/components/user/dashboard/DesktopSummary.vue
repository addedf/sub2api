<template>
  <div class="desktop-summary card">
    <div class="costs">
      <div v-if="!isSimple">
        <span>{{ t('common.availableBalance') }}</span>
        <strong class="balance">${{ balanceText }}</strong>
      </div>
      <table>
        <thead>
          <tr><th>{{ t('usage.costDetails') }}</th><th>{{ t('dashboard.actual') }}</th><th>{{ t('dashboard.standard') }}</th></tr>
        </thead>
        <tbody>
          <tr><th>{{ t('common.today') }}</th><td>${{ (stats.today_actual_cost ?? 0).toFixed(4) }}</td><td>${{ (stats.today_cost ?? 0).toFixed(4) }}</td></tr>
          <tr><th>{{ t('common.total') }}</th><td>${{ (stats.total_actual_cost ?? 0).toFixed(4) }}</td><td>${{ (stats.total_cost ?? 0).toFixed(4) }}</td></tr>
        </tbody>
      </table>
    </div>
    <div class="tokens">
      <div v-for="row in rows" :key="row.label" class="token-row">
        <div class="reading"><span>{{ row.label }}</span><strong>{{ compact(row.total) }}</strong></div>
        <div class="meter" aria-hidden="true">
          <span v-for="part in row.parts" :key="part.label" :style="{ width: part.share + '%', background: part.color }"></span>
        </div>
        <dl class="parts">
          <div v-for="part in row.parts" :key="part.label">
            <dt><i :style="{ background: part.color }"></i>{{ part.label }}</dt>
            <dd :title="part.value.toLocaleString()">{{ compact(part.value) }}</dd>
            <dd>{{ Math.round(part.share) }}%</dd>
          </div>
        </dl>
      </div>
    </div>
    <dl class="activity">
      <div>
        <dt>{{ t('dashboard.todayRequests') }}</dt>
        <dd><strong>{{ (stats.today_requests ?? 0).toLocaleString() }}</strong>{{ t('common.total') }} · {{ (stats.total_requests ?? 0).toLocaleString() }}</dd>
      </div>
      <div>
        <dt>{{ t('dashboard.apiKeys') }}</dt>
        <dd><strong>{{ stats.total_api_keys }}</strong><span class="active-count">{{ stats.active_api_keys }} {{ t('common.active') }}</span></dd>
      </div>
      <div>
        <dt>{{ t('dashboard.performance') }}</dt>
        <dd><strong>{{ compact(stats.rpm) }} <small>RPM</small></strong>{{ compact(stats.tpm) }} TPM</dd>
      </div>
      <div><dt>{{ t('dashboard.avgResponse') }}</dt><dd><strong>{{ duration }}</strong></dd></div>
    </dl>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { UserDashboardStats } from '@/api/usage'
import { formatTokensK as compact } from '@/utils/format'
import { useThemeChartColors } from '@/composables/useThemeChartColors'

const props = defineProps<{ stats: UserDashboardStats; isSimple: boolean; balanceText: string; duration: string }>()
const { t } = useI18n()
const colors = useThemeChartColors()
const rows = computed(() => (['today', 'total'] as const).map(period => {
  const stats = props.stats
  const parts = [
    { label: t('dashboard.input'), value: (stats[`${period}_input_tokens`] ?? 0), color: colors.value.tokens.input },
    { label: t('dashboard.output'), value: (stats[`${period}_output_tokens`] ?? 0), color: colors.value.tokens.output },
    { label: t('dashboard.cache'), value: (stats[`${period}_cache_creation_tokens`] ?? 0) + (stats[`${period}_cache_read_tokens`] ?? 0), color: colors.value.tokens.cacheRead }
  ]
  const sum = parts.reduce((count, part) => count + part.value, 0)
  return {
    label: period === 'today' ? t('dashboard.todayTokens') : t('dashboard.totalTokens'),
    total: stats[`${period}_tokens`],
    parts: parts.map(part => ({ ...part, share: sum ? 100 * part.value / sum : 0 }))
  }
}))
</script>

<style scoped>
.desktop-summary {
  display: grid;
  grid-template-columns: 1.05fr 1.18fr 1fr;
  padding: 16px 0;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  line-height: 1.45;
  color: var(--signal-muted);
}
.desktop-summary > * {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-width: 0;
  padding: 0 clamp(12px, 1vw, 22px);
  overflow-wrap: anywhere;
}
.desktop-summary > * + * { border-left: 1px solid var(--signal-line); }
strong { font-size: 20px; color: var(--signal-text); line-height: 1.25; font-weight: 650; }
.balance { display: block; color: var(--signal-accent); font-size: clamp(28px, 2.1vw, 36px); letter-spacing: -.03em; }
.costs { gap: 12px; }
table { text-align: right; border-collapse: separate; border-spacing: 0 6px; }
th { font-weight: 400; }
th:first-child { text-align: left; }
td { color: var(--signal-text); font-weight: 550; }
.token-row + .token-row, .activity > div + div { border-top: 1px solid var(--signal-line); padding-top: 5px; margin-top: 5px; }
.reading, .activity > div { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
.meter { background: var(--simple-soft); display: flex; height: 4px; border-radius: 4px; overflow: hidden; margin: 4px 0 3px; }
.parts { display: grid; grid-template-columns: repeat(3, 1fr); gap: 5px; font-size: 11px; }
.parts dt { display: flex; gap: 4px; align-items: center; }
.parts i { width: 6px; height: 6px; border-radius: 50%; }
.parts dd:first-of-type { color: var(--signal-text); font-weight: 600; }
.activity dd { text-align: right; font-size: 11px; }
.activity strong { display: block; }
.activity small { font-size: 11px; font-weight: 500; }
.active-count { color: #16835d; }
.dark .active-count { color: #7be2ba; }
</style>
