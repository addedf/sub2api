import { defineStore } from 'pinia'
import { ref } from 'vue'
import { paymentAPI, redeemAPI, usageAPI } from '@/api'
import type {
  CheckoutInfoResponse,
  CreateOrderRequest,
  CreateOrderResult,
  PaymentOrder,
  RedeemHistoryItem,
  RedeemResult,
  TrendDataPoint,
} from '@/types/api'
import { getDateRange } from '@/utils/format'
import { useAuthStore } from './auth'

export type BillingRange = '7d' | '30d' | '3m'

export const useBillingStore = defineStore('billing', () => {
  const checkoutInfo = ref<CheckoutInfoResponse | null>(null)
  const orders = ref<PaymentOrder[]>([])
  const redeemHistory = ref<RedeemHistoryItem[]>([])
  const spendTrend = ref<TrendDataPoint[]>([])
  const range = ref<BillingRange>('7d')
  const loading = ref(false)

  async function fetchBillingOverview(targetRange: BillingRange = range.value): Promise<void> {
    range.value = targetRange
    loading.value = true
    try {
      const days = targetRange === '7d' ? 7 : targetRange === '30d' ? 30 : 90
      const dateRange = getDateRange(days)
      const [ordersRes, redeemRes, trendRes] = await Promise.allSettled([
        paymentAPI.getMyOrders({ page: 1, page_size: 30 }),
        redeemAPI.getHistory(1, 20),
        usageAPI.getDashboardTrend({ ...dateRange, granularity: 'day' }),
      ])

      if (ordersRes.status === 'fulfilled') {
        orders.value = ordersRes.value.items || []
      }
      if (redeemRes.status === 'fulfilled') {
        redeemHistory.value = redeemRes.value.items || []
      }
      if (trendRes.status === 'fulfilled') {
        spendTrend.value = trendRes.value.trend || []
      }
    } finally {
      loading.value = false
    }
  }

  async function fetchCheckoutInfo(force = false): Promise<CheckoutInfoResponse | null> {
    if (checkoutInfo.value && !force) return checkoutInfo.value
    try {
      checkoutInfo.value = await paymentAPI.getCheckoutInfo()
      return checkoutInfo.value
    } catch {
      if (force) checkoutInfo.value = null
      return null
    }
  }

  async function redeemCode(code: string): Promise<RedeemResult> {
    const result = await redeemAPI.redeem(code)
    const authStore = useAuthStore()
    if (typeof result.new_balance === 'number') {
      authStore.updateLocalBalance(result.new_balance)
    } else {
      void authStore.fetchProfile()
    }
    try {
      const hist = await redeemAPI.getHistory(1, 20)
      redeemHistory.value = hist.items || []
    } catch {
      // ignore
    }
    return result
  }

  async function createPaymentOrder(payload: CreateOrderRequest): Promise<CreateOrderResult> {
    const res = await paymentAPI.createOrder(payload)
    void paymentAPI
      .getMyOrders({ page: 1, page_size: 30 })
      .then((list) => {
        orders.value = list.items || []
      })
      .catch(() => {})
    return res
  }

  function reset(): void {
    checkoutInfo.value = null
    orders.value = []
    redeemHistory.value = []
    spendTrend.value = []
  }

  return {
    checkoutInfo,
    orders,
    redeemHistory,
    spendTrend,
    range,
    loading,
    fetchBillingOverview,
    fetchCheckoutInfo,
    redeemCode,
    createPaymentOrder,
    reset,
  }
})
