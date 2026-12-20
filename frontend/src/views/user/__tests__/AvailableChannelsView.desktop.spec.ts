import { flushPromises, mount } from '@vue/test-utils'
import { nextTick, ref } from 'vue'
import { createI18n } from 'vue-i18n'
import zh from '@/i18n/locales/zh/dashboard'
import common from '@/i18n/locales/zh/common'
import { expect, it, vi } from 'vitest'
import AvailableChannelsView from '../AvailableChannelsView.vue'

const desktop = ref(true)
vi.mock('@/composables/useSimpleDesktop', () => ({ useSimpleDesktop: () => desktop }))
vi.mock('@/components/layout/AppLayout.vue', () => ({ default: { template: '<main><slot /></main>' } }))
vi.mock('@/stores/app', () => ({ useAppStore: () => ({ cachedPublicSettings: null }) }))
vi.mock('@/api/groups', () => ({ default: { getUserGroupRates: async () => ({ 1: 0.8 }) } }))
vi.mock('@/api/channels', () => ({ default: {
  getAvailable: async () => ['openai', 'anthropic'].map((platform, i) => ({
    name: 'Channel ' + i, description: 'Service ' + i,
    platforms: [{ platform, groups: [
      { id: i + 1, name: 'Group ' + i, platform, rate_multiplier: 1 },
      ...(i === 1 ? [{ id: 3, name: 'Beta', platform, rate_multiplier: 2 }] : [])
    ],
      supported_models: [{ name: 'Model ' + i, platform, pricing: null }] }]
  }))
} }))

it('combines channel search, platform and group filters only on the customer desktop', async () => {
  const wrapper = mount(AvailableChannelsView, { global: {
    plugins: [createI18n({ legacy: false, locale: 'zh', messages: { zh: { ...zh, ...common } } })],
    stubs: {
      GroupBadge: { props: ['name', 'userRateMultiplier'], template: '<span>{{ name }} {{ userRateMultiplier }}</span>' },
      SupportedModelChip: { props: ['model'], template: '<span>{{ model.name }}</span>' },
      Icon: true, PlatformIcon: true
    }
  } })
  await flushPromises()
  const cards = () => wrapper.findAll('[data-testid="channel-cards"] > section')
  expect(cards()).toHaveLength(2)
  expect(cards()[0].text()).toContain('0.8')
  await wrapper.get('aside fieldset:last-child button:last-child').trigger('click')
  expect(cards()).toHaveLength(1)
  expect(cards()[0].text()).toContain('Model 1')
  expect(cards()[0].text()).toContain('Beta')
  expect(cards()[0].text()).not.toContain('Group 1')
  await wrapper.get('input').setValue('Group 1')
  expect(cards()).toHaveLength(0)
  await wrapper.get('input').setValue('')
  await wrapper.get('aside fieldset:first-of-type button:nth-child(2)').trigger('click')
  expect(cards()[0].text()).toContain('Model 0')
  await wrapper.get('input').setValue('Model 1')
  expect(cards()).toHaveLength(0)
  desktop.value = false
  await nextTick()
  expect(wrapper.find('aside').exists()).toBe(false)
  expect(wrapper.get('[data-testid="desktop-channels"]').text()).toContain('Model 1')
  wrapper.unmount()
})
