<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useKeysStore } from '@/stores/keys'
import { useUsageStore } from '@/stores/usage'
import { useToast } from '@/composables/useToast'
import { formatCompactTokens, formatMoney } from '@/utils/format'
import CountUpNumber from '@/components/CountUpNumber.vue'
import SkeletonBlock from '@/components/SkeletonBlock.vue'
import RechargeSheet from '@/components/RechargeSheet.vue'
import ConnectHubSheet from '@/components/ConnectHubSheet.vue'
import KeyFormSheet from '@/components/KeyFormSheet.vue'
import KeyTestSheet from '@/components/KeyTestSheet.vue'

const router = useRouter()
const authStore = useAuthStore()
const keysStore = useKeysStore()
const usageStore = useUsageStore()
const { showSuccess, showToast } = useToast()

const refreshing = ref(false)
const balanceSpinning = ref(false)
const activeBarIdx = ref(6)

const showRecharge = ref(false)
const showConnect = ref(false)
const showCreateKey = ref(false)
const showKeyTest = ref(false)

const stats = computed(() => usageStore.stats)

const todayTokensFmt = computed(() => formatCompactTokens(stats.value?.today_tokens))

const cacheHitRate = computed(() => {
  const s = stats.value
  if (!s) return 0
  const totalIn = (s.today_input_tokens || 0) + (s.today_cache_read_tokens || 0)
  if (totalIn <= 0) return 0
  return Math.round(((s.today_cache_read_tokens || 0) / totalIn) * 100)
})

const todaySaved = computed(() => {
  const s = stats.value
  if (!s) return 0
  return Math.max(0, Number((s.today_cost || 0) - (s.today_actual_cost || 0)))
})

const hasTrendData = computed(() => usageStore.trend7d.length > 0)

const sparkDays = computed(() => {
  const raw = usageStore.trend7d
  const weekLabels = ['日', '一', '二', '三', '四', '五', '六']
  if (!raw.length) {
    const today = new Date()
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(today)
      d.setDate(today.getDate() - (6 - i))
      return {
        label: i === 6 ? '今天' : weekLabels[d.getDay()],
        requests: 0,
        actual_cost: 0,
        heightPct: 14,
      }
    })
  }
  const slice = raw.slice(-7)
  const maxReq = Math.max(1, ...slice.map((d) => d.requests || 0))
  return slice.map((item, idx) => {
    const dt = new Date(item.date)
    const isLast = idx === slice.length - 1
    const label = isLast ? '今天' : Number.isNaN(dt.getTime()) ? item.date.slice(-2) : weekLabels[dt.getDay()]
    return {
      label,
      requests: item.requests || 0,
      actual_cost: item.actual_cost || 0,
      heightPct: Math.max(12, Math.round(((item.requests || 0) / maxReq) * 92)),
    }
  })
})

const selectedSpark = computed(() => {
  const list = sparkDays.value
  const safeIdx = Math.min(activeBarIdx.value, Math.max(0, list.length - 1))
  return list[safeIdx] || { label: '今天', requests: 0, actual_cost: 0, heightPct: 12 }
})

const latestAnnouncement = computed(() => usageStore.announcements[0] || null)

async function loadAll(): Promise<void> {
  await Promise.allSettled([
    authStore.fetchProfile(),
    usageStore.fetchHomeDashboard(),
    keysStore.fetchKeys(),
  ])
  activeBarIdx.value = Math.max(0, sparkDays.value.length - 1)
}

async function onPullRefresh(): Promise<void> {
  refreshing.value = true
  await loadAll()
  refreshing.value = false
  showSuccess('工作台数据已刷新')
}

async function onRefreshBalance(): Promise<void> {
  balanceSpinning.value = true
  window.setTimeout(() => {
    balanceSpinning.value = false
  }, 620)
  await Promise.allSettled([
    authStore.fetchProfile(),
    usageStore.fetchHomeDashboard(),
  ])
  showSuccess('余额与用量数据已刷新')
}

function openAnnouncement(): void {
  if (latestAnnouncement.value) {
    void usageStore.markAnnouncementRead(latestAnnouncement.value.id)
    showToast(latestAnnouncement.value.title, 'primary')
  }
  void router.push('/usage')
}

onMounted(() => {
  void loadAll()
})
</script>

<template>
  <van-pull-refresh v-model="refreshing" @refresh="onPullRefresh">
    <section class="page-stack reveal">
      <!-- ① 晨曦三色暖阳余额主卡 -->
      <div class="hero-surface balance-card">
        <div class="balance-top">
          <span class="balance-label">
            <span class="badge-pill badge-amber" style="height: 20px">💰 实时余额</span>
            <span v-if="stats?.rpm" class="badge-pill badge-pink" style="height: 20px">
              RPM {{ Math.round(stats.rpm) }}
            </span>
          </span>
          <button
            type="button"
            class="icon-btn press refresh-btn"
            aria-label="刷新余额"
            @click="onRefreshBalance"
          >
            <svg
              class="refresh-ico"
              :class="{ spinning: balanceSpinning }"
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.9"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="M21 12a9 9 0 1 1-2.6-6.3" />
              <path d="M21 3v6h-6" />
            </svg>
          </button>
        </div>

        <div class="balance-value">
          <span class="cny">$</span>
          <CountUpNumber :value="authStore.balance" :decimals="2" :duration="850" />
        </div>

        <p class="balance-sub">
          <template v-if="todaySaved > 0">
            今日折扣已省 <b class="pink-accent">${{ formatMoney(todaySaved) }}</b>
          </template>
          <template v-else>
            并发配额 <b class="blue-accent">{{ authStore.user?.concurrency ?? 0 }}</b> 路
          </template>
          <template v-if="stats?.yesterday_site_rank">
            · 昨日排名 <b class="blue-accent">#{{ stats.yesterday_site_rank.rank }}</b>
          </template>
        </p>

        <div class="balance-actions">
          <button type="button" class="btn btn-primary press flex-1" @click="showRecharge = true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
              <path d="M12 5v14M5 12h14" />
            </svg>
            立即充值
          </button>
          <button
            type="button"
            class="btn btn-outline press flex-1 glass-btn"
            @click="router.push({ path: '/billing', query: { seg: 'billing' } })"
          >
            账单明细
          </button>
        </div>
      </div>

      <!-- ② 今日用量 2×2 彩色图标统计卡 -->
      <div>
        <div class="section-head">
          <h2>今日概览</h2>
          <button type="button" class="section-link press" @click="router.push('/usage')">
            用量详情 →
          </button>
        </div>

        <div v-if="usageStore.loadingHome && !stats" class="stat-grid">
          <div v-for="i in 4" :key="i" class="card stat">
            <SkeletonBlock width="60%" height="14px" />
            <SkeletonBlock width="75%" height="26px" />
            <SkeletonBlock width="45%" height="12px" />
          </div>
        </div>

        <div v-else class="stat-grid">
          <div class="card stat press" @click="router.push('/usage')">
            <div class="stat-head">
              <span class="lbl">请求次数</span>
              <span class="stat-ico tile-blue">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                  <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
                </svg>
              </span>
            </div>
            <span class="num">
              <CountUpNumber :value="stats?.today_requests ?? 0" :decimals="0" :duration="600" />
              <small>次</small>
            </span>
            <span class="meta-ok">累计 {{ (stats?.total_requests ?? 0).toLocaleString() }} 次</span>
          </div>

          <div class="card stat press" @click="router.push('/usage')">
            <div class="stat-head">
              <span class="lbl">Token 消耗</span>
              <span class="stat-ico tile-pink">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                  <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
                </svg>
              </span>
            </div>
            <span class="num">
              <CountUpNumber :value="todayTokensFmt.value" :decimals="todayTokensFmt.decimals" :duration="600" />
              <small>{{ todayTokensFmt.unit || 'tok' }}</small>
            </span>
            <span class="meta-pink">缓存命中 {{ cacheHitRate }}%</span>
          </div>

          <div class="card stat press" @click="router.push('/usage')">
            <div class="stat-head">
              <span class="lbl">今日实际扣费</span>
              <span class="stat-ico tile-coral">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M9 10h6M9 14h6M12 7v10" />
                </svg>
              </span>
            </div>
            <span class="num">
              $<CountUpNumber :value="stats?.today_actual_cost ?? 0" :decimals="2" :duration="600" />
            </span>
            <span class="meta-muted">标准价 ${{ formatMoney(stats?.today_cost ?? 0) }}</span>
          </div>

          <div class="card stat press" @click="router.push('/keys')">
            <div class="stat-head">
              <span class="lbl">在线密钥</span>
              <span class="stat-ico tile-mint">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                  <circle cx="8" cy="15" r="4" />
                  <path d="m11 12 9-9" />
                </svg>
              </span>
            </div>
            <span class="num">
              <CountUpNumber :value="stats?.active_api_keys ?? keysStore.activeCount" :decimals="0" :duration="600" />
              <small>把活跃</small>
            </span>
            <span class="meta-blue">
              均延迟 {{ Math.round(stats?.average_duration_ms ?? 0) }}ms
            </span>
          </div>
        </div>
      </div>

      <!-- ③ 近 7 日交互柱状趋势卡 -->
      <div class="card spark-card">
        <div class="spark-head">
          <span class="spark-title">近 7 日调用趋势</span>
          <span class="badge-pill badge-blue">
            <template v-if="!hasTrendData && selectedSpark.requests === 0">
              {{ selectedSpark.label === '今天' ? '今天' : `周${selectedSpark.label}` }} · 暂无调用记录
            </template>
            <template v-else>
              {{ selectedSpark.label === '今天' ? '今天' : `周${selectedSpark.label}` }} ·
              {{ selectedSpark.requests.toLocaleString() }} 次 · ${{ formatMoney(selectedSpark.actual_cost) }}
            </template>
          </span>
        </div>
        <div class="spark">
          <button
            v-for="(item, idx) in sparkDays"
            :key="idx"
            type="button"
            class="bar-col"
            :class="{ active: idx === activeBarIdx }"
            @click="activeBarIdx = idx"
          >
            <div class="bar" :style="{ height: `${item.heightPct}%` }" />
            <span class="day-lbl">{{ item.label }}</span>
          </button>
        </div>
      </div>

      <!-- ④ 樱粉兑换码快速入口 -->
      <button
        type="button"
        class="card press redeem-entry"
        @click="router.push({ path: '/billing', query: { seg: 'redeem' } })"
      >
        <span class="tile tile-pink">
          <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="8" width="18" height="4" rx="1" />
            <path d="M12 8v13" />
            <path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7" />
            <path d="M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5" />
          </svg>
        </span>
        <div class="redeem-entry-main">
          <div class="redeem-entry-title">兑换码快速充值</div>
          <div class="redeem-entry-desc">输入卡密，余额秒级到账</div>
        </div>
        <span class="btn btn-soft-pink btn-sm">去兑换</span>
      </button>

      <!-- 4 宫格金刚区 -->
      <div class="quick-grid">
        <button type="button" class="quick-item press" @click="showRecharge = true">
          <span class="tile tile-coral">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </span>
          <span>快捷充值</span>
        </button>
        <button type="button" class="quick-item press" @click="showCreateKey = true">
          <span class="tile tile-blue">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round">
              <circle cx="7.5" cy="15.5" r="4.5" />
              <path d="m21 2-9.6 9.6" />
              <path d="m15.5 7.5 3 3L22 7l-3-3" />
            </svg>
          </span>
          <span>创建密钥</span>
        </button>
        <button type="button" class="quick-item press" @click="showConnect = true">
          <span class="tile tile-pink">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round">
              <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
              <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
            </svg>
          </span>
          <span>一键接入</span>
        </button>
        <button type="button" class="quick-item press" @click="showKeyTest = true">
          <span class="tile tile-mint">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
              <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
            </svg>
          </span>
          <span>测连通</span>
        </button>
      </div>

      <!-- ⑤ 暖杏色公告卡 -->
      <div v-if="latestAnnouncement" class="announce-card press" @click="openAnnouncement">
        <span class="tile tile-coral" style="width: 38px; height: 38px">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
            <path d="m3 11 18-5v12L3 14v-3z" />
            <path d="M11.6 16.8a3 3 0 1 1-5.8-1.6" />
          </svg>
        </span>
        <div class="announce-main">
          <div class="announce-title">
            <span v-if="!latestAnnouncement.read_at" class="unread-dot" />
            {{ latestAnnouncement.title }}
          </div>
          <p class="announce-desc">{{ latestAnnouncement.content }}</p>
        </div>
      </div>
    </section>

    <RechargeSheet v-model:show="showRecharge" />
    <ConnectHubSheet v-model:show="showConnect" />
    <KeyFormSheet v-model:show="showCreateKey" />
    <KeyTestSheet v-model:show="showKeyTest" />
  </van-pull-refresh>
</template>

<style scoped>
.balance-card {
  padding: 18px 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.balance-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.balance-label {
  display: flex;
  align-items: center;
  gap: 6px;
}

.refresh-btn {
  width: 36px;
  height: 36px;
}

.refresh-ico.spinning {
  animation: acSpin 0.6s var(--ac-ease-out);
}

.balance-value {
  font-size: 30px;
  line-height: 1.15;
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--ac-accent);
  display: flex;
  align-items: baseline;
  gap: 4px;
}

.balance-value .cny {
  font-size: 18px;
  font-weight: 600;
  opacity: 0.88;
}

.balance-sub {
  font-size: 12px;
  color: var(--ac-text-secondary);
}

.pink-accent {
  color: var(--ac-pink-text);
}

.blue-accent {
  color: var(--ac-blue-text);
}

.balance-actions {
  display: flex;
  gap: 10px;
  margin-top: 4px;
}

.flex-1 {
  flex: 1;
}

.glass-btn {
  background: color-mix(in srgb, var(--ac-surface) 74%, transparent);
}

.stat-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.stat {
  padding: 13px 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.stat-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.stat-ico {
  width: 30px;
  height: 30px;
  border-radius: 10px;
  display: grid;
  place-items: center;
}

.stat .num {
  font-size: 22px;
  line-height: 1.2;
  font-weight: 600;
}

.stat .num small {
  font-size: 12px;
  font-weight: 500;
  color: var(--ac-text-tertiary);
  margin-left: 2px;
}

.stat .lbl {
  font-size: 12px;
  color: var(--ac-text-tertiary);
}

.meta-ok {
  font-size: 11px;
  color: var(--ac-success-text);
}
.meta-pink {
  font-size: 11px;
  color: var(--ac-pink-text);
}
.meta-muted {
  font-size: 11px;
  color: var(--ac-text-tertiary);
}
.meta-blue {
  font-size: 11px;
  color: var(--ac-blue-text);
}

.spark-card {
  padding: 14px 16px;
}

.spark-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

.spark-title {
  font-size: 13px;
  font-weight: 600;
}

.spark {
  display: flex;
  align-items: flex-end;
  gap: 8px;
  height: 72px;
  padding-top: 8px;
}

.bar-col {
  flex: 1;
  height: 100%;
  border: none;
  background: transparent;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  align-items: center;
  gap: 5px;
  cursor: pointer;
}

.bar {
  width: 100%;
  border-radius: 8px 8px 4px 4px;
  background: var(--ac-blue-soft);
  border: 1px solid color-mix(in srgb, var(--ac-blue) 22%, transparent);
  transition: background-color 0.2s ease, border-color 0.2s ease;
}

.bar-col.active .bar {
  background: linear-gradient(180deg, var(--ac-primary), var(--ac-pink));
  border-color: transparent;
}

.day-lbl {
  font-size: 11px;
  color: var(--ac-text-tertiary);
}

.bar-col.active .day-lbl {
  color: var(--ac-primary);
  font-weight: 600;
}

.redeem-entry {
  width: 100%;
  text-align: left;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 13px 15px;
  background: linear-gradient(120deg, var(--ac-surface) 30%, var(--ac-pink-soft) 140%);
}

.redeem-entry-main {
  flex: 1;
  min-width: 0;
}

.redeem-entry-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--ac-text);
}

.redeem-entry-desc {
  font-size: 12px;
  color: var(--ac-text-tertiary);
  margin-top: 2px;
}

.quick-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
}

.quick-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 7px;
  padding: 10px 4px;
  background: var(--ac-surface);
  border: 1px solid var(--ac-border);
  border-radius: 18px;
  color: var(--ac-text-secondary);
  box-shadow: var(--ac-shadow-card);
}

.quick-item span:last-child {
  font-size: 12px;
  font-weight: 500;
}

.announce-card {
  background: var(--ac-surface-warm);
  border: 1px solid var(--ac-border);
  border-radius: 20px;
  padding: 13px 15px;
  display: flex;
  gap: 12px;
  align-items: flex-start;
}

.announce-main {
  flex: 1;
  min-width: 0;
}

.announce-title {
  font-size: 14px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 6px;
}

.unread-dot {
  width: 6px;
  height: 6px;
  border-radius: 99px;
  background: var(--ac-coral);
  flex: none;
}

.announce-desc {
  font-size: 12px;
  color: var(--ac-text-secondary);
  margin-top: 3px;
  line-height: 1.45;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>
