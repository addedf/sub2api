import { ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useBillingStore } from '@/stores/billing'
import { rechargeMethods } from '@/utils/recharge'

export function useRecharge() {
  const auth = useAuthStore()
  const billing = useBillingStore()
  const checkoutReady = ref(false)
  const availableMethods = ref<ReturnType<typeof rechargeMethods>>([])
  const selectedMethod = ref('')
  const checkoutNotice = ref('')
  let request = 0

  async function loadCheckout() {
    const current = ++request
    checkoutReady.value = false
    const [settings, info] = await Promise.all([
      auth.loadPublicSettings(true),
      billing.fetchCheckoutInfo(true),
    ])
    if (current !== request) return
    const methods = rechargeMethods(settings?.payment_enabled, info)
    availableMethods.value = methods
    if (settings?.payment_enabled == null || (settings.payment_enabled && !info)) {
      checkoutNotice.value = '支付配置加载失败，请稍后重试或使用兑换码充值。'
    } else if (!methods.length) {
      checkoutNotice.value = '当前站点暂未开启在线充值（暂无可用支付渠道），请使用兑换码充值。'
    } else {
      checkoutNotice.value = ''
    }
    if (!methods.some(({ key }) => key === selectedMethod.value)) {
      selectedMethod.value = methods[0]?.key ?? ''
    }
    checkoutReady.value = true
  }

  return { checkoutReady, availableMethods, selectedMethod, checkoutNotice, loadCheckout }
}
