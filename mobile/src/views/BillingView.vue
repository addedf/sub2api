<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useBillingStore, type BillingRange } from '@/stores/billing'
import { useThemeStore } from '@/stores/theme'
import { useToast } from '@/composables/useToast'
import { getErrorMessage } from '@/utils/error'
import { formatDateTime, formatMoney } from '@/utils/format'
import { launchWarmConfetti, triggerHaptic } from '@/utils/motion'
import CountUpNumber from '@/components/CountUpNumber.vue'
import SkeletonBlock from '@/components/SkeletonBlock.vue'
import RechargeSheet from '@/components/RechargeSheet.vue'
import type { CreateOrderResult } from '@/types/api'

type BillingSeg = 'billing' | 'redeem' | 'topup'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const billingStore = useBillingStore()
const themeStore = useThemeStore()
const { showSuccess, showError, showInfo } = useToast()

const activeSeg = ref<BillingSeg>(parseSeg(route.query.seg))
const refreshing = ref(false)
const showRechargeSheet = ref(false)

/* Redeem 3-state machine: input -> pending -> success */
const redeemStep = ref<'input' | 'pending' | 'success'>('input')
const redeemCode = ref('')
const redeemAddedValue = ref(0)
const redeemResultType = ref('balance')
const redeemAfterBalance = ref(0)
const confettiRef = ref<HTMLElement | null>(null)

/* Inline top-up */
const INLINE_AMOUNTS = [20, 100, 300]
const inlineAmount = ref(100)
const customAmount = ref<string | number>('')
const selectedPayMethod = ref('')
const creatingOrder = ref(false)
const lastOrder = ref<CreateOrderResult | null>(null)
const checkoutReady = ref(false)

function parseSeg(raw: unknown): BillingSeg {
  if (raw === 'redeem' || raw === 'topup') return raw
  return 'billing'
}

watch(
  () => route.query.seg,
  (seg) => {
    activeSeg.value = parseSeg(seg)
  }
)

function setSeg(seg: BillingSeg): void {
  activeSeg.value = seg
  void router.replace({ path: '/billing', query: { seg } })
  if (seg === 'topup') {
    void billingStore.fetchCheckoutInfo()
  }
}

/* Balance & spend trend SVG curve (re-colors dynamically with accent / dark theme) */
const trendColor = computed(() => {
  const accent = themeStore.accent
  const isDark = themeStore.dark
  if (accent === 'pink') return isDark ? '#FF8EB0' : '#F26B94'
  if (accent === 'blue') return isDark ? '#74B9FF' : '#459BF5'
  return isDark ? '#FF9478' : '#F97352'
})

const svgChart = computed(() => {
  const raw = billingStore.spendTrend
  const W = 320
  const H = 68
  const pad = 7
  const values = raw.length >= 2 ? raw.map((d) => Number(d.actual_cost || 0)) : [0, 0, 0, 0, 0, 0, 0]
  const min = Math.min(...values)
  const max = Math.max(...values)
  const pts: Array<[number, number]> = values.map((v, i) => [
    pad + i * ((W - pad * 2) / Math.max(1, values.length - 1)),
    H - pad - ((v - min) / (max - min || 1)) * (H - pad * 2),
  ])
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ')
  const area = `${line} L ${W - pad} ${H} L ${pad} ${H} Z`
  const last = pts[pts.length - 1]
  const fromLabel = raw[0]?.date ? raw[0].date.slice(5) : '起点'
  return { line, area, last, fromLabel }
})

const periodIncome = computed(() => {
  const orderIn = billingStore.orders
    .filter((o) => ['PAID', 'COMPLETED'].includes(String(o.status).toUpperCase()))
    .reduce((sum, o) => sum + Number(o.amount || 0), 0)
  const redeemIn = billingStore.redeemHistory
    .filter((h) => h.type === 'balance' || h.type === 'admin_balance')
    .reduce((sum, h) => sum + Number(h.value || 0), 0)
  return orderIn + redeemIn
})

const periodSpend = computed(() =>
  billingStore.spendTrend.reduce((sum, d) => sum + Number(d.actual_cost || 0), 0)
)

interface CombinedTx {
  id: string
  title: string
  time: string
  amount: number
  dir: 'in' | 'out'
  badge: 'mint' | 'pink' | 'coral' | 'blue'
  sortTs: number
}

const combinedTxList = computed<CombinedTx[]>(() => {
  const list: CombinedTx[] = []

  for (const o of billingStore.orders) {
    const isCompleted = ['PAID', 'COMPLETED'].includes(String(o.status).toUpperCase())
    list.push({
      id: `order-${o.id}`,
      title: `充值订单 · ${o.payment_type} (${o.status})`,
      time: formatDateTime(o.created_at),
      amount: Number(o.amount || 0),
      dir: 'in',
      badge: isCompleted ? 'mint' : 'blue',
      sortTs: new Date(o.created_at).getTime() || 0,
    })
  }

  for (const h of billingStore.redeemHistory) {
    list.push({
      id: `redeem-${h.id}`,
      title: `兑换码到账 (${h.code.slice(0, 10)}${h.code.length > 10 ? '…' : ''})`,
      time: formatDateTime(h.used_at || h.created_at),
      amount: Number(h.value || 0),
      dir: 'in',
      badge: 'pink',
      sortTs: new Date(h.used_at || h.created_at).getTime() || 0,
    })
  }

  for (const d of billingStore.spendTrend) {
    if ((d.actual_cost || 0) > 0) {
      list.push({
        id: `spend-${d.date}`,
        title: `API 调用扣费 (${d.requests} 次)`,
        time: d.date,
        amount: Number(d.actual_cost || 0),
        dir: 'out',
        badge: 'coral',
        sortTs: new Date(d.date).getTime() || 0,
      })
    }
  }

  return list.sort((a, b) => b.sortTs - a.sortTs).slice(0, 30)
})

function exportCsv(): void {
  const rows = [
    ['类型', '标题', '时间', '金额'],
    ...combinedTxList.value.map((r) => [
      r.dir === 'in' ? '入账' : '消耗',
      r.title,
      r.time,
      `${r.dir === 'in' ? '+' : '-'}${r.amount.toFixed(4)}`,
    ]),
  ]
  const csv = '\ufeff' + rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `sub2api-billing-${billingStore.range}.csv`
  a.click()
  URL.revokeObjectURL(url)
  showInfo('账单 CSV 已生成并开始下载')
}

/* Redeem code input sanitizer & 3-state execution */
function onRedeemInput(e: Event): void {
  const input = e.target as HTMLInputElement
  redeemCode.value = input.value.toUpperCase().replace(/[^A-Z0-9-]/g, '')
}

const canRedeem = computed(() => redeemCode.value.replace(/-/g, '').length >= 6)

async function submitRedeem(): Promise<void> {
  if (!canRedeem.value) return
  redeemStep.value = 'pending'
  const started = Date.now()

  try {
    const res = await billingStore.redeemCode(redeemCode.value.trim())
    const elapsed = Date.now() - started
    if (elapsed < 500) {
      await new Promise((r) => window.setTimeout(r, 500 - elapsed))
    }
    redeemAddedValue.value = Number(res.value || 0)
    redeemResultType.value = res.type || 'balance'
    redeemAfterBalance.value =
      typeof res.new_balance === 'number' ? res.new_balance : authStore.balance
    redeemStep.value = 'success'
    triggerHaptic([12, 40, 18])
    await nextTick()
    launchWarmConfetti(confettiRef.value)
  } catch (err) {
    redeemStep.value = 'input'
    showError(getErrorMessage(err, '兑换失败，请检查兑换码是否有效'))
  }
}

function resetRedeem(goBilling = false): void {
  redeemStep.value = 'input'
  redeemCode.value = ''
  if (goBilling) {
    setSeg('billing')
    void billingStore.fetchBillingOverview(billingStore.range)
  }
}

/* Online recharge */
const availableMethods = computed(() => {
  const methods = billingStore.checkoutInfo?.methods || {}
  return Object.entries(methods)
    .filter(([, m]) => m.available)
    .map(([key, m]) => ({
      key,
      label: m.display_name || key,
    }))
})

const paymentUnavailable = computed(() => {
  if (authStore.publicSettings?.payment_enabled === false) return true
  if (billingStore.checkoutInfo?.balance_disabled === true) return true
  if (checkoutReady.value && availableMethods.value.length === 0) return true
  return false
})

const customAmountText = computed(() => String(customAmount.value ?? '').trim())
const hasCustomAmount = computed(() => customAmountText.value.length > 0)

const effectiveAmount = computed(() => {
  if (hasCustomAmount.value) {
    const custom = Number(customAmountText.value)
    if (Number.isFinite(custom) && custom > 0) return custom
  }
  return inlineAmount.value
})

function bonusForAmount(amt: number): number {
  const tiers = billingStore.checkoutInfo?.recharge_bonus_tiers
  if (!tiers?.length) return 0
  let matched = 0
  for (const t of tiers) {
    if (amt >= t.min_amount) matched = t.bonus_percent
  }
  return matched > 0 ? Number(((amt * matched) / 100).toFixed(2)) : 0
}

async function handleInlinePay(): Promise<void> {
  if (paymentUnavailable.value) {
    showError('当前站点暂未开启在线充值，请使用兑换码充值')
    return
  }
  const paymentType = selectedPayMethod.value || availableMethods.value[0]?.key
  if (!paymentType) {
    showError('当前暂无可用的支付渠道')
    return
  }
  creatingOrder.value = true
  try {
    const res = await billingStore.createPaymentOrder({
      amount: effectiveAmount.value,
      payment_type: paymentType,
      order_type: 'balance',
      return_url: `${window.location.origin}/billing`,
    })
    lastOrder.value = res
    if (res.pay_url) {
      showSuccess('充值订单已创建，正在跳转支付')
      window.open(res.pay_url, '_blank', 'noopener')
    } else {
      showSuccess(`订单 #${res.order_id} 已创建`)
    }
  } catch (err) {
    showError(getErrorMessage(err, '创建充值订单失败'))
  } finally {
    creatingOrder.value = false
  }
}

async function switchRange(r: BillingRange): Promise<void> {
  await billingStore.fetchBillingOverview(r)
}

async function onPullRefresh(): Promise<void> {
  refreshing.value = true
  await Promise.allSettled([
    authStore.fetchProfile(),
    billingStore.fetchBillingOverview(billingStore.range),
    billingStore.fetchCheckoutInfo(true),
  ])
  refreshing.value = false
  showSuccess('账单与兑换记录已更新')
}

onMounted(async () => {
  await Promise.allSettled([
    authStore.loadPublicSettings(),
    billingStore.fetchBillingOverview(billingStore.range),
    billingStore.fetchCheckoutInfo(),
  ])
  checkoutReady.value = true
  if (!selectedPayMethod.value && availableMethods.value.length) {
    selectedPayMethod.value = availableMethods.value[0].key
  }
})
</script>

<template>
  <van-pull-refresh v-model="refreshing" @refresh="onPullRefresh">
    <section class="page-stack reveal">
      <div class="seg">
        <button
          type="button"
          class="press"
          :class="{ active: activeSeg === 'billing' }"
          @click="setSeg('billing')"
        >
          账单流水
        </button>
        <button
          type="button"
          class="press"
          :class="{ active: activeSeg === 'redeem' }"
          @click="setSeg('redeem')"
        >
          兑换码
        </button>
        <button
          type="button"
          class="press"
          :class="{ active: activeSeg === 'topup' }"
          @click="setSeg('topup')"
        >
          在线充值
        </button>
      </div>

      <!-- 子视图 4A：账单流水 -->
      <div v-if="activeSeg === 'billing'" class="page-stack">
        <div class="hero-surface trend-card">
          <div class="trend-top">
            <div>
              <div class="sub-label">当前可用余额</div>
              <div class="balance-inline">
                <span class="cny">$</span>
                <CountUpNumber :value="authStore.balance" :decimals="2" :duration="800" />
              </div>
            </div>
            <button type="button" class="btn btn-primary btn-sm press" @click="showRechargeSheet = true">
              + 充值
            </button>
          </div>

          <svg viewBox="0 0 320 68" preserveAspectRatio="none" class="trend-svg">
            <defs>
              <linearGradient id="acBillGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" :stop-color="trendColor" stop-opacity="0.24" />
                <stop offset="100%" :stop-color="trendColor" stop-opacity="0" />
              </linearGradient>
            </defs>
            <path :d="svgChart.area" fill="url(#acBillGrad)" />
            <path
              :d="svgChart.line"
              fill="none"
              :stroke="trendColor"
              stroke-width="2.3"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
            <circle :cx="svgChart.last[0]" :cy="svgChart.last[1]" r="4" :fill="trendColor" />
          </svg>

          <div class="trend-axis">
            <span>{{ svgChart.fromLabel }}</span>
            <span>今天</span>
          </div>
        </div>

        <div class="chips">
          <button
            type="button"
            class="chip press"
            :class="{ active: billingStore.range === '7d' }"
            @click="switchRange('7d')"
          >
            近 7 天
          </button>
          <button
            type="button"
            class="chip press"
            :class="{ active: billingStore.range === '30d' }"
            @click="switchRange('30d')"
          >
            近 30 天
          </button>
          <button
            type="button"
            class="chip press"
            :class="{ active: billingStore.range === '3m' }"
            @click="switchRange('3m')"
          >
            近 3 月
          </button>
        </div>

        <div class="summary-grid">
          <div class="card sum-box">
            <div class="sum-lbl">本期入账</div>
            <div class="sum-val in tabular-nums">+${{ formatMoney(periodIncome) }}</div>
          </div>
          <div class="card sum-box">
            <div class="sum-lbl">本期消耗</div>
            <div class="sum-val out tabular-nums">-${{ formatMoney(periodSpend) }}</div>
          </div>
        </div>

        <div>
          <div class="section-head">
            <h2>收支明细</h2>
            <button type="button" class="section-link press" @click="exportCsv">导出 CSV</button>
          </div>

          <div v-if="billingStore.loading && !combinedTxList.length" class="card menu-card">
            <div v-for="i in 3" :key="i" class="tx">
              <SkeletonBlock width="36px" height="36px" radius="12px" />
              <div style="flex: 1; display: flex; flex-direction: column; gap: 6px">
                <SkeletonBlock width="60%" height="14px" />
                <SkeletonBlock width="40%" height="11px" />
              </div>
            </div>
          </div>

          <div v-else-if="!combinedTxList.length" class="card empty-inline">
            暂无账单流水记录
          </div>

          <div v-else class="card menu-card">
            <div v-for="row in combinedTxList" :key="row.id" class="tx">
              <span class="tile tx-ico" :class="`tile-${row.badge}`">
                {{ row.dir === 'in' ? '＋' : '－' }}
              </span>
              <div class="tx-main">
                <div class="tx-title">{{ row.title }}</div>
                <div class="tx-time">{{ row.time }}</div>
              </div>
              <span class="tx-amt tabular-nums" :class="row.dir">
                {{ row.dir === 'in' ? '+' : '-' }}${{ formatMoney(row.amount) }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- 子视图 4B：兑换码三态机（全场唯一马卡龙彩带庆祝） -->
      <div v-else-if="activeSeg === 'redeem'" class="page-stack">
        <!-- State 1: Input -->
        <div v-if="redeemStep === 'input'" class="card redeem-card">
          <span class="tile tile-pink redeem-hero-ico">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
              <rect x="3" y="8" width="18" height="4" rx="1" />
              <path d="M12 8v13" />
              <path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7" />
              <path d="M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5" />
            </svg>
          </span>
          <div>
            <div class="redeem-title">兑换码充值</div>
            <p class="redeem-sub">输入卡密立即增加账户余额或并发配额</p>
          </div>
          <input
            :value="redeemCode"
            type="text"
            maxlength="32"
            placeholder="请输入兑换码"
            autocomplete="off"
            class="code-input mono"
            @input="onRedeemInput"
          />
          <button
            type="button"
            class="btn btn-primary w-full press"
            :disabled="!canRedeem"
            @click="submitRedeem"
          >
            立即兑换
          </button>
        </div>

        <!-- State 2: Pending spinner -->
        <div v-else-if="redeemStep === 'pending'" class="card redeem-card redeem-pending">
          <span class="tile tile-pink redeem-hero-ico">
            <span class="spinner" />
          </span>
          <div class="redeem-title">正在核验兑换码…</div>
          <p class="redeem-sub">与账务中心同步余额中</p>
        </div>

        <!-- State 3: Success spring checkmark + 32-particle macaron confetti -->
        <div v-else class="card redeem-card redeem-success">
          <div ref="confettiRef" class="fx" />
          <span class="ok-badge">
            <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="var(--ac-success)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
              <circle class="ring" cx="12" cy="12" r="9.5" pathLength="1" opacity=".35" />
              <path class="ring" d="m7.5 12.5 3.2 3.2L17 8.8" pathLength="1" />
            </svg>
          </span>
          <div class="redeem-title">兑换成功！</div>
          <div class="redeem-gain tabular-nums">
            {{ redeemResultType === 'concurrency' ? `+${redeemAddedValue} 并发` : `+$${formatMoney(redeemAddedValue)}` }}
          </div>
          <p class="redeem-after">
            最新余额 $<CountUpNumber :value="redeemAfterBalance" :decimals="2" :duration="800" />（已同步至首页与账单）
          </p>
          <div class="redeem-actions">
            <button type="button" class="btn btn-ghost press flex-1" @click="resetRedeem(false)">
              继续兑换
            </button>
            <button type="button" class="btn btn-primary press flex-1" @click="resetRedeem(true)">
              查看流水
            </button>
          </div>
        </div>

        <div>
          <div class="section-head">
            <h2>最近兑换记录</h2>
          </div>
          <div v-if="!billingStore.redeemHistory.length" class="card empty-inline">
            暂无兑换历史记录
          </div>
          <div v-else class="card menu-card">
            <div v-for="h in billingStore.redeemHistory" :key="h.id" class="tx">
              <span class="badge-pill badge-pink">卡密</span>
              <div class="tx-main">
                <div class="tx-title mono">{{ h.code }}</div>
                <div class="tx-time">{{ formatDateTime(h.used_at || h.created_at) }}</div>
              </div>
              <span class="tx-amt in tabular-nums">
                {{ h.type === 'concurrency' ? `+${h.value} 并发` : `+$${formatMoney(h.value)}` }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- 子视图 4C：在线充值 -->
      <div v-else class="page-stack">
        <div class="card topup-card">
          <div v-if="paymentUnavailable" class="empty-inline" style="display:flex;flex-direction:column;align-items:center;gap:10px">
            <span>当前站点暂未开启在线充值（暂无可用支付渠道），请使用「兑换码」充值。</span>
            <button type="button" class="btn btn-soft-pink btn-sm press" @click="setSeg('redeem')">
              前往兑换码充值
            </button>
          </div>

          <template v-else>
            <div class="topup-title">选择充值金额</div>
            <div class="amt-grid">
              <button
                v-for="amt in INLINE_AMOUNTS"
                :key="amt"
                type="button"
                class="amt-item press"
                :class="{ active: !hasCustomAmount && inlineAmount === amt }"
                @click="inlineAmount = amt; customAmount = ''"
              >
                <span v-if="bonusForAmount(amt) > 0" class="amt-tag">赠 ${{ bonusForAmount(amt) }}</span>
                <div class="amt-val tabular-nums">¥{{ amt }}</div>
                <div class="amt-sub">{{ amt === 20 ? '轻量体验' : amt === 100 ? '最受欢迎' : '团队主力' }}</div>
              </button>
            </div>

            <div class="field">
              <label for="custom-amt">自定义金额（选填）</label>
              <div class="input-box">
                <input
                  id="custom-amt"
                  v-model="customAmount"
                  type="number"
                  min="1"
                  step="1"
                  placeholder="输入任意充值金额"
                />
              </div>
            </div>

            <div class="topup-title">支付渠道</div>
            <div class="chips">
              <button
                v-for="m in availableMethods"
                :key="m.key"
                type="button"
                class="chip press"
                :class="{ active: selectedPayMethod === m.key }"
                @click="selectedPayMethod = m.key"
              >
                {{ m.label }}
              </button>
            </div>

            <button
              type="button"
              class="btn btn-primary w-full press"
              :disabled="creatingOrder"
              @click="handleInlinePay"
            >
              <span v-if="creatingOrder" class="spinner" />
              <span>
                {{
                  creatingOrder
                    ? '正在生成订单…'
                    : `立即支付 ¥${formatMoney(effectiveAmount)}${bonusForAmount(effectiveAmount) > 0 ? `（含赠 $${formatMoney(bonusForAmount(effectiveAmount))}）` : ''}`
                }}
              </span>
            </button>

            <div v-if="lastOrder" class="card order-result">
              <div class="order-result-title">
                订单创建成功 · {{ lastOrder.out_trade_no || `#${lastOrder.order_id}` }}
              </div>
              <div class="order-result-sub">
                应付：¥{{ formatMoney(lastOrder.pay_amount) }}
              </div>
              <a
                v-if="lastOrder.pay_url"
                :href="lastOrder.pay_url"
                target="_blank"
                rel="noopener"
                class="btn btn-soft-blue btn-sm w-full press"
              >
                打开支付页面
              </a>
            </div>
          </template>
        </div>
      </div>
    </section>

    <RechargeSheet v-model:show="showRechargeSheet" />
  </van-pull-refresh>
</template>

<style scoped>
.trend-card {
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.trend-top {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
}

.sub-label {
  font-size: 12px;
  color: var(--ac-text-secondary);
}

.balance-inline {
  font-size: 26px;
  font-weight: 600;
  color: var(--ac-accent);
  display: flex;
  align-items: baseline;
  gap: 3px;
}

.balance-inline .cny {
  font-size: 16px;
}

.trend-svg {
  width: 100%;
  height: 68px;
  display: block;
}

.trend-axis {
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  color: var(--ac-text-tertiary);
}

.summary-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.sum-box {
  padding: 12px 14px;
}

.sum-lbl {
  font-size: 12px;
  color: var(--ac-text-tertiary);
}

.sum-val {
  font-size: 20px;
  font-weight: 600;
  margin-top: 4px;
}

.sum-val.in {
  color: var(--ac-success-text);
}

.sum-val.out {
  color: var(--ac-coral-text);
}

.tx-ico {
  width: 36px;
  height: 36px;
  font-weight: 700;
  font-size: 13px;
}

.tx-main {
  flex: 1;
  min-width: 0;
}

.tx-title {
  font-size: 14px;
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tx-time {
  font-size: 11px;
  color: var(--ac-text-tertiary);
  margin-top: 2px;
}

.tx-amt {
  font-size: 15px;
  font-weight: 600;
  flex: none;
}

.tx-amt.in {
  color: var(--ac-success-text);
}

.tx-amt.out {
  color: var(--ac-text-secondary);
}

.empty-inline {
  text-align: center;
  padding: 24px 16px;
  font-size: 13px;
  color: var(--ac-text-tertiary);
}

/* Redeem 3-State Flow */
.redeem-card {
  padding: 22px 16px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  text-align: center;
  position: relative;
}

.redeem-pending {
  padding: 32px 16px;
}

.redeem-success {
  padding: 24px 16px;
}

.redeem-hero-ico {
  width: 54px;
  height: 54px;
  border-radius: 18px;
}

.redeem-title {
  font-size: 20px;
  font-weight: 600;
}

.redeem-sub {
  font-size: 13px;
  color: var(--ac-text-tertiary);
  margin-top: 3px;
}

.code-input {
  width: 100%;
  height: 48px;
  border-radius: 16px;
  border: 1.5px solid var(--ac-border-strong);
  background: var(--ac-surface-raised);
  padding: 0 16px;
  font-size: 17px;
  letter-spacing: 0.06em;
  color: var(--ac-text);
  outline: none;
  text-align: center;
  text-transform: uppercase;
}

.code-input:focus {
  border-color: var(--ac-pink);
}

.ok-badge {
  width: 84px;
  height: 84px;
  border-radius: 999px;
  background: var(--ac-success-soft);
  display: grid;
  place-items: center;
  animation: acPopIn 0.45s var(--ac-ease-spring) both;
}

@keyframes acPopIn {
  from {
    transform: scale(0.4);
    opacity: 0;
  }
  to {
    transform: scale(1);
    opacity: 1;
  }
}

.ok-badge .ring {
  stroke-dasharray: 1;
  stroke-dashoffset: 1;
  animation: acDraw 0.35s var(--ac-ease-out) 0.18s forwards;
}

@keyframes acDraw {
  to {
    stroke-dashoffset: 0;
  }
}

.fx {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
  border-radius: 20px;
  z-index: 5;
}

.redeem-gain {
  font-size: 28px;
  font-weight: 600;
  color: var(--ac-accent);
}

.redeem-after {
  font-size: 13px;
  color: var(--ac-text-secondary);
}

.redeem-actions {
  display: flex;
  gap: 10px;
  width: 100%;
  margin-top: 4px;
}

.flex-1 {
  flex: 1;
}

/* Online Top-Up */
.topup-card {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.topup-title {
  font-size: 15px;
  font-weight: 600;
}

.amt-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
}

.amt-item {
  padding: 12px 8px;
  border-radius: 16px;
  border: 1.5px solid var(--ac-border);
  background: var(--ac-surface);
  color: var(--ac-text);
  text-align: center;
  position: relative;
}

.amt-item.active {
  border-color: var(--ac-primary);
  background: var(--ac-primary-soft);
  color: var(--ac-primary-soft-text);
}

.amt-val {
  font-size: 18px;
  font-weight: 600;
}

.amt-sub {
  font-size: 11px;
  color: var(--ac-text-tertiary);
  margin-top: 2px;
}

.amt-tag {
  position: absolute;
  top: -8px;
  right: 6px;
  background: var(--ac-pink);
  color: #ffffff;
  font-size: 10px;
  padding: 1px 6px;
  border-radius: 999px;
  font-weight: 600;
}

.order-result {
  background: var(--ac-success-soft);
  border-color: color-mix(in srgb, var(--ac-success) 35%, var(--ac-border));
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.order-result-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--ac-success-text);
}

.order-result-sub {
  font-size: 12px;
  color: var(--ac-text-secondary);
}

@media (prefers-reduced-motion: reduce) {
  .ok-badge,
  .ok-badge .ring {
    animation-duration: 1ms !important;
    animation-delay: 0ms !important;
  }
}
</style>
