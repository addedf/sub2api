import { createPinia } from 'pinia'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { nextTick, ref } from 'vue'
import { expect, it, vi } from 'vitest'
import ModelPlazaContent from '../ModelPlazaContent.vue'
import type { ModelPlazaGroup, PlazaModel } from '@/api/modelPlaza'
import zh from '@/i18n/locales/zh/dashboard'
import common from '@/i18n/locales/zh/common'

const desktop = ref(true)
const copy = vi.fn()
vi.mock('@/composables/useSimpleDesktop', () => ({ useSimpleDesktop: () => desktop }))
vi.mock('@/composables/useClipboard', () => ({ useClipboard: () => ({ copyToClipboard: copy }) }))
vi.mock('@/stores/auth', () => ({ useAuthStore: () => ({ isAuthenticated: true }) }))
vi.mock('@/stores/app', () => ({ useAppStore: () => ({ cachedPublicSettings: null }) }))

it('shows customer prices and preserves the full table in details, table mode and non-desktop layouts', async () => {
  const text: PlazaModel = {
    name: 'text-model', platform: 'openai', official_pricing: { input_price: 3e-6, output_price: 6e-6, cache_read_price: null, cache_write_price: null },
    pricing: {
      billing_mode: 'token', input_price: 4e-6, output_price: 8e-6, cache_read_price: null, cache_write_price: null,
      image_input_price: null, image_output_price: null, per_request_price: null, intervals: []
    }
  }
  const group: ModelPlazaGroup = {
    id: 1, name: 'Alpha', description: '', platform: 'openai', subscription_type: 'standard',
    rate_multiplier: 1, user_rate_multiplier: 0.25, is_exclusive: false,
    peak_rate_enabled: false, peak_start: '', peak_end: '', peak_rate_multiplier: 1,
    image_rate_independent: false, image_rate_multiplier: 1,
    video_rate_independent: true, video_rate_multiplier: 2, long_context_pricing_enabled: false,
    models: [text, { ...text, name: 'video-model', pricing: { ...text.pricing!, billing_mode: 'video', per_request_price: 0.04 } }]
  }
  const wrapper = mount(ModelPlazaContent, {
    props: { response: { description: '', groups: [group] }, loading: false },
    global: {
      plugins: [createPinia(), createI18n({ legacy: false, locale: 'zh', messages: { zh: { ...zh, ...common } } })],
      stubs: { GroupBadge: true, PlatformIcon: true, Icon: true, teleport: true }
    }
  })
  const cards = wrapper.findAll('article')
  expect(cards).toHaveLength(2)
  expect(cards[0].text()).toContain('$1.00')
  expect(cards[0].text()).toContain('$2.00')
  expect(cards[0].text()).toContain(zh.modelPlaza.table.paidPrice)
  expect(cards[1].text()).toContain(zh.modelPlaza.table.paidPriceByRate)
  expect(cards[1].text()).toContain('$0.08')
  await cards[0].get('header button').trigger('click')
  expect(copy).toHaveBeenCalledWith('text-model')
  await cards[0].get('footer button').trigger('click')
  expect(wrapper.get('[role="dialog"] table').text()).toContain('$6.00')
  expect(wrapper.get('[role="dialog"] table').text()).not.toContain('video-model')
  await wrapper.get('.modal-close').trigger('click')
  await wrapper.get('.customer-segments button:last-child').trigger('click')
  expect(wrapper.findAll('tbody tr')).toHaveLength(2)
  await wrapper.get('.customer-segments button:first-child').trigger('click')
  await wrapper.get('input').setValue('video')
  expect(wrapper.findAll('article')).toHaveLength(1)
  desktop.value = false
  await nextTick()
  expect(wrapper.find('.customer-segments').exists()).toBe(false)
  expect(wrapper.get('table').text()).toContain('video-model')
  wrapper.unmount()
})
