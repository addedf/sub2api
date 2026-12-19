<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useUsageStore, type UsagePeriod } from '@/stores/usage'
import { useToast } from '@/composables/useToast'
import { formatDateTime, formatMoney, formatShortTokens, groupBadgeTone } from '@/utils/format'
import SkeletonBlock from '@/components/SkeletonBlock.vue'

const usageStore = useUsageStore()
const { showSuccess } = useToast()

const refreshing = ref(false)

const PERIODS: Array<{ key: UsagePeriod; label: string }> = [
  { key: 'today', label: '今日' },
  { key: '7d', label: '近 7 天' },
  { key: '30d', label: '近 30 天' },
]

const BAR_COLORS = [
  'var(--ac-coral)',
  'var(--ac-blue)',
  'var(--ac-pink)',
  'var(--ac-success)',
  'var(--ac-accent)',
]

const totals = computed(() => {
  const trend = usageStore.snapshotTrend
  if (trend.length) {
    let tokens = 0
    let cost = 0
    let input = 0
    let output = 0
    let cacheRead = 0
    for (const p of trend) {
      tokens += p.total_tokens || 0
      cost += p.actual_cost || 0
      input += p.input_tokens || 0
      output += p.output_tokens || 0
      cacheRead += p.cache_read_tokens || 0
    }
    return { tokens, cost, input, output, cacheRead }
  }
  const s = usageStore.stats
  if (usageStore.period === 'today' && s) {
    return {
      tokens: s.today_tokens || 0,
      cost: s.today_actual_cost || 0,
      input: s.today_input_tokens || 0,
      output: s.today_output_tokens || 0,
      cacheRead: s.today_cache_read_tokens || 0,
    }
  }
  return { tokens: 0, cost: 0, input: 0, output: 0, cacheRead: 0 }
})

const composition = computed(() => {
  const sum = totals.value.cacheRead + totals.value.input + totals.value.output
  if (sum <= 0) {
    return { cachePct: 0, inPct: 0, outPct: 0 }
  }
  const cachePct = Math.round((totals.value.cacheRead / sum) * 100)
  const inPct = Math.round((totals.value.input / sum) * 100)
  const outPct = Math.max(0, 100 - cachePct - inPct)
  return { cachePct, inPct, outPct }
})

const sortedModels = computed(() => {
  const list = [...usageStore.modelStats].sort((a, b) => (b.actual_cost || 0) - (a.actual_cost || 0))
  const totalCost = list.reduce((s, m) => s + (m.actual_cost || 0), 0)
  return list.slice(0, 6).map((m, idx) => ({
    ...m,
    pct: totalCost > 0 ? Math.max(2, Math.round(((m.actual_cost || 0) / totalCost) * 100)) : 0,
    color: BAR_COLORS[idx % BAR_COLORS.length],
  }))
})

const latencyBadge = computed(() => {
  const s = usageStore.stats
  if (!s) return '实时监控'
  const rpm = Math.round(s.rpm || 0)
  const ms = Math.round(s.average_duration_ms || 0)
  return `RPM ${rpm} · ${ms}ms`
})

async function switchPeriod(p: UsagePeriod): Promise<void> {
  if (usageStore.period === p && usageStore.logs.length) return
  await usageStore.fetchUsageView(p)
}

async function onPullRefresh(): Promise<void> {
  refreshing.value = true
  await usageStore.fetchUsageView(usageStore.period)
  refreshing.value = false
  showSuccess('用量数据已刷新')
}

onMounted(() => {
  void usageStore.fetchUsageView(usageStore.period)
})
</script>

<template>
  <van-pull-refresh v-model="refreshing" @refresh="onPullRefresh">
    <section class="page-stack reveal">
      <div class="usage-top">
        <div class="chips">
          <button
            v-for="p in PERIODS"
            :key="p.key"
            type="button"
            class="chip press"
            :class="{ active: usageStore.period === p.key }"
            @click="switchPeriod(p.key)"
          >
            {{ p.label }}
          </button>
        </div>
        <span class="badge-pill badge-blue">{{ latencyBadge }}</span>
      </div>

      <!-- 汇总双拼 + 缓存命中彩色进度条 -->
      <div v-if="usageStore.loadingUsage && !usageStore.snapshotTrend.length" class="hero-surface summary-card">
        <SkeletonBlock width="45%" height="14px" />
        <SkeletonBlock width="68%" height="28px" style="margin-top: 8px" />
        <SkeletonBlock width="100%" height="8px" radius="999px" style="margin-top: 14px" />
      </div>

      <div v-else class="hero-surface summary-card">
        <div class="summary-top">
          <div>
            <div class="summary-label">区间总消耗 Token</div>
            <div class="summary-tok tabular-nums">{{ totals.tokens.toLocaleString('zh-CN') }}</div>
          </div>
          <div class="summary-right">
            <div class="summary-label">实际扣费</div>
            <div class="summary-cost tabular-nums">${{ formatMoney(totals.cost) }}</div>
          </div>
        </div>

        <div class="progress-track" style="margin-top: 12px">
          <div :style="{ width: `${composition.cachePct}%`, background: 'var(--ac-blue)' }" />
          <div :style="{ width: `${composition.inPct}%`, background: 'var(--ac-coral)' }" />
          <div :style="{ width: `${composition.outPct}%`, background: 'var(--ac-pink)' }" />
        </div>

        <div class="legend-row">
          <span><b style="color: var(--ac-blue-text)">●</b> 缓存读取 {{ composition.cachePct }}%</span>
          <span><b style="color: var(--ac-coral-text)">●</b> 输入 {{ composition.inPct }}%</span>
          <span><b style="color: var(--ac-pink-text)">●</b> 输出 {{ composition.outPct }}%</span>
        </div>
      </div>

      <!-- 模型消耗构成 -->
      <div class="card model-card">
        <div class="model-head">
          <span class="model-title">模型消耗构成</span>
          <span class="model-sub">按实际费用占比</span>
        </div>

        <div v-if="usageStore.loadingUsage && !sortedModels.length" class="model-list">
          <SkeletonBlock v-for="i in 3" :key="i" width="100%" height="24px" />
        </div>

        <div v-else-if="!sortedModels.length" class="empty-inline">
          该周期内暂无模型调用记录
        </div>

        <div v-else class="model-list">
          <div v-for="m in sortedModels" :key="m.model" class="model-bar-row">
            <div class="model-row-top">
              <span class="model-name">{{ m.model }}</span>
              <span class="model-val tabular-nums">${{ formatMoney(m.actual_cost) }} ({{ m.pct }}%)</span>
            </div>
            <div class="progress-track" style="height: 7px">
              <div :style="{ width: `${m.pct}%`, background: m.color, borderRadius: '999px' }" />
            </div>
          </div>
        </div>
      </div>

      <!-- 最近请求日志 -->
      <div>
        <div class="section-head">
          <h2>最近请求日志</h2>
          <span class="stream-hint">共 {{ usageStore.logs.length }} 条</span>
        </div>

        <div v-if="usageStore.loadingUsage && !usageStore.logs.length" class="card menu-card">
          <div v-for="i in 3" :key="i" class="tx">
            <SkeletonBlock width="76px" height="22px" radius="999px" />
            <div style="flex: 1; display: flex; flex-direction: column; gap: 6px">
              <SkeletonBlock width="60%" height="14px" />
              <SkeletonBlock width="80%" height="11px" />
            </div>
          </div>
        </div>

        <div v-else-if="!usageStore.logs.length" class="card empty-inline">
          当前时间段暂无调用日志
        </div>

        <div v-else class="card menu-card">
          <div v-for="log in usageStore.logs" :key="log.id" class="tx">
            <span class="badge-pill log-badge" :class="`badge-${groupBadgeTone(log.model)}`">
              {{ log.model }}
            </span>
            <div class="log-main">
              <div class="log-top">
                <span>{{ log.api_key?.name || `Key #${log.api_key_id}` }}</span>
                <span v-if="log.duration_ms" class="log-ms">· {{ log.duration_ms }}ms</span>
              </div>
              <div class="log-sub">
                入 {{ formatShortTokens(log.input_tokens) }}
                <template v-if="log.cache_read_tokens > 0">
                  / 缓存 {{ formatShortTokens(log.cache_read_tokens) }}
                </template>
                / 出 {{ formatShortTokens(log.output_tokens) }} · {{ formatDateTime(log.created_at) }}
              </div>
            </div>
            <span class="log-fee tabular-nums">-${{ formatMoney(log.actual_cost, 4) }}</span>
          </div>
        </div>
      </div>
    </section>
  </van-pull-refresh>
</template>

<style scoped>
.usage-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

.summary-card {
  padding: 16px;
}

.summary-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
}

.summary-label {
  font-size: 12px;
  color: var(--ac-text-secondary);
}

.summary-tok {
  font-size: 26px;
  font-weight: 600;
  margin-top: 2px;
}

.summary-right {
  text-align: right;
}

.summary-cost {
  font-size: 22px;
  font-weight: 600;
  color: var(--ac-accent);
  margin-top: 2px;
}

.legend-row {
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  color: var(--ac-text-secondary);
  margin-top: 7px;
}

.model-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.model-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.model-title {
  font-size: 15px;
  font-weight: 600;
}

.model-sub {
  font-size: 12px;
  color: var(--ac-text-tertiary);
}

.model-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.model-bar-row {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.model-row-top {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  font-size: 12px;
}

.model-name {
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.model-val {
  color: var(--ac-text-secondary);
  flex: none;
}

.stream-hint {
  font-size: 12px;
  color: var(--ac-text-tertiary);
}

.empty-inline {
  text-align: center;
  padding: 20px 12px;
  font-size: 13px;
  color: var(--ac-text-tertiary);
}

.log-badge {
  max-width: 112px;
  overflow: hidden;
  text-overflow: ellipsis;
}

.log-main {
  flex: 1;
  min-width: 0;
}

.log-top {
  font-size: 13px;
  font-weight: 500;
  display: flex;
  align-items: center;
  gap: 4px;
}

.log-ms {
  color: var(--ac-text-tertiary);
  font-size: 12px;
  font-weight: 400;
}

.log-sub {
  font-size: 11px;
  color: var(--ac-text-tertiary);
  margin-top: 2px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.log-fee {
  font-size: 13px;
  font-weight: 600;
  color: var(--ac-text-secondary);
  flex: none;
}
</style>
