<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import BottomSheet from './BottomSheet.vue'
import { useAuthStore } from '@/stores/auth'
import { useBillingStore } from '@/stores/billing'
import { useToast } from '@/composables/useToast'
import { getErrorMessage } from '@/utils/error'
import { formatMoney } from '@/utils/format'
import type { CreateOrderResult } from '@/types/api'

const props = defineProps<{
  show: boolean
}>()

const emit = defineEmits<{
  (e: 'update:show', value: boolean): void
  (e: 'ordered', result: CreateOrderResult): void
}>()

const router = useRouter()
const authStore = useAuthStore()
const billingStore = useBillingStore()
const { showSuccess, showError } = useToast()

const PRESET_AMOUNTS = [50, 100, 200]
const selectedAmount = ref(100)
const selectedMethod = ref('')
const submitting = ref(false)
const checkoutReady = ref(false)
const createdOrder = ref<CreateOrderResult | null>(null)

const availableMethods = computed(() => {
  const methods = billingStore.checkoutInfo?.methods || {}
  return Object.entries(methods)
    .filter(([, m]) => m.available)
    .map(([key, m]) => ({
      key,
      label: m.display_name || methodLabel(key),
    }))
})

const paymentUnavailable = computed(() => {
  if (authStore.publicSettings?.payment_enabled === false) return true
  if (billingStore.checkoutInfo?.balance_disabled === true) return true
  if (checkoutReady.value && availableMethods.value.length === 0) return true
  return false
})

function methodLabel(key: string): string {
  const map: Record<string, string> = {
    alipay: '支付宝',
    alipay_direct: '支付宝',
    wxpay: '微信支付',
    wxpay_direct: '微信支付',
    stripe: 'Stripe',
    easypay: '易支付',
    bepusdt: 'USDT',
  }
  return map[key] || key
}

function bonusForAmount(amt: number): number {
  const tiers = billingStore.checkoutInfo?.recharge_bonus_tiers
  if (!tiers?.length) return 0
  let matched = 0
  for (const t of tiers) {
    if (amt >= t.min_amount) matched = t.bonus_percent
  }
  return matched > 0 ? Number(((amt * matched) / 100).toFixed(2)) : 0
}

watch(
  () => props.show,
  async (open) => {
    if (!open) return
    createdOrder.value = null
    checkoutReady.value = false
    await Promise.allSettled([
      authStore.loadPublicSettings(),
      billingStore.fetchCheckoutInfo(),
    ])
    checkoutReady.value = true
    if (!selectedMethod.value && availableMethods.value.length) {
      selectedMethod.value = availableMethods.value[0].key
    }
  }
)

function goRedeem(): void {
  emit('update:show', false)
  void router.push({ path: '/billing', query: { seg: 'redeem' } })
}

async function handleOrder(): Promise<void> {
  if (paymentUnavailable.value) {
    showError('当前站点暂未开启在线充值，请使用兑换码充值')
    return
  }
  const paymentType = selectedMethod.value || availableMethods.value[0]?.key
  if (!paymentType) {
    showError('当前暂无可用的支付渠道')
    return
  }
  submitting.value = true
  try {
    const res = await billingStore.createPaymentOrder({
      amount: selectedAmount.value,
      payment_type: paymentType,
      order_type: 'balance',
      return_url: `${window.location.origin}/billing`,
    })
    createdOrder.value = res
    emit('ordered', res)
    if (res.pay_url) {
      showSuccess('订单已创建，正在前往收银台')
      window.open(res.pay_url, '_blank', 'noopener')
    } else {
      showSuccess(`充值订单 #${res.order_id} 已创建`)
    }
  } catch (err) {
    showError(getErrorMessage(err, '创建充值订单失败'))
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <BottomSheet :show="show" title="快捷充值余额" @update:show="emit('update:show', $event)">
    <div v-if="paymentUnavailable" class="disabled-box">
      <p>当前站点暂未开启在线充值（暂无可用支付渠道），请使用兑换码充值。</p>
      <button type="button" class="btn btn-soft-pink btn-sm press" style="margin-top: 10px" @click="goRedeem">
        前往兑换码充值
      </button>
    </div>

    <template v-else>
      <div class="amt-grid">
        <button
          v-for="amt in PRESET_AMOUNTS"
          :key="amt"
          type="button"
          class="amt-item press"
          :class="{ active: selectedAmount === amt }"
          @click="selectedAmount = amt"
        >
          <span v-if="bonusForAmount(amt) > 0" class="amt-tag">赠 ¥{{ bonusForAmount(amt) }}</span>
          <div class="amt-val tabular-nums">¥{{ amt }}</div>
          <div class="amt-sub">{{ amt === 50 ? '即时到账' : amt === 100 ? '推荐' : '超值' }}</div>
        </button>
      </div>

      <div class="chips">
        <button
          v-for="m in availableMethods"
          :key="m.key"
          type="button"
          class="chip press"
          :class="{ active: selectedMethod === m.key }"
          @click="selectedMethod = m.key"
        >
          {{ m.label }}
        </button>
      </div>

      <button
        type="button"
        class="btn btn-primary w-full press"
        :disabled="submitting"
        @click="handleOrder"
      >
        <span v-if="submitting" class="spinner" />
        <span>
          {{
            submitting
              ? '正在创建订单…'
              : `立即充值 ¥${formatMoney(selectedAmount)}${bonusForAmount(selectedAmount) > 0 ? `（含赠 ¥${formatMoney(bonusForAmount(selectedAmount))}）` : ''}`
          }}
        </span>
      </button>

      <div v-if="createdOrder" class="card order-box">
        <div class="order-title">订单已创建 · {{ createdOrder.out_trade_no || `#${createdOrder.order_id}` }}</div>
        <div class="order-sub">应付金额：¥{{ formatMoney(createdOrder.pay_amount) }}</div>
        <a
          v-if="createdOrder.pay_url"
          :href="createdOrder.pay_url"
          target="_blank"
          rel="noopener"
          class="btn btn-soft-blue btn-sm w-full press"
        >
          打开支付链接
        </a>
      </div>
    </template>
  </BottomSheet>
</template>

<style scoped>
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

.disabled-box {
  padding: 18px;
  border-radius: 16px;
  background: var(--ac-bg-sunken);
  color: var(--ac-text-secondary);
  font-size: 13px;
  text-align: center;
}

.order-box {
  background: var(--ac-success-soft);
  border-color: color-mix(in srgb, var(--ac-success) 35%, var(--ac-border));
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.order-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--ac-success-text);
}

.order-sub {
  font-size: 12px;
  color: var(--ac-text-secondary);
}
</style>
