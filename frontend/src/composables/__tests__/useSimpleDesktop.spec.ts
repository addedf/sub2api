import { mount } from '@vue/test-utils'
import { computed, defineComponent, h, nextTick, reactive } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { isSimpleDesktopPage, provideSimpleDesktop, useSimpleDesktop } from '../useSimpleDesktop'
import { applySiteTheme, DEFAULT_SITE_THEME, setThemePreset } from '../useSiteTheme'

const customer = { isAdmin: false, isObserver: false }
const dashboard = { path: '/dashboard', name: 'Dashboard', meta: {} }
const classes = () => [...document.body.classList].filter(name => name.startsWith('simple-')).sort()
const allClasses = ['simple-coral', 'simple-desktop', 'simple-warm']
const Child = defineComponent({
  setup() {
    const desktop = useSimpleDesktop()
    return () => h('span', desktop.value ? 'desktop' : 'original')
  }
})

function mountPage(auth = customer) {
  return mount(defineComponent({
    setup() {
      provideSimpleDesktop(computed(() => isSimpleDesktopPage(dashboard, auth)))
      return () => h(Child)
    }
  }))
}

afterEach(() => {
  vi.restoreAllMocks()
  setThemePreset(null)
  applySiteTheme(DEFAULT_SITE_THEME)
})

describe('Simple Theme desktop scope', () => {
  it.each(['/admin', '/Admin/accounts', '/setup', '/setup/'])('excludes %s regardless of role', path => {
    expect(isSimpleDesktopPage({ ...dashboard, path }, customer)).toBe(false)
  })

  it('checks route permissions and leaves custom home content alone', () => {
    const home = { ...dashboard, path: '/home', name: 'Home' }
    expect(isSimpleDesktopPage({ ...dashboard, meta: { requiresAdmin: true } }, customer)).toBe(false)
    expect(isSimpleDesktopPage(home, customer, '<p>Custom</p>')).toBe(false)
    expect(isSimpleDesktopPage(home, customer, '  ')).toBe(true)
    expect(isSimpleDesktopPage({ ...dashboard, path: '/login', name: 'Login' }, customer, 'Custom')).toBe(true)
  })

  it('keeps components and teleported overlays in sync across viewport and role changes', async () => {
    const media = Object.assign(new EventTarget(), { matches: false })
    const matchMedia = vi.spyOn(window, 'matchMedia').mockReturnValue(media as MediaQueryList)
    const auth = reactive({ ...customer })
    const wrapper = mountPage(auth)
    expect(matchMedia).toHaveBeenCalledWith('(min-width: 1024px)')
    expect(wrapper.text()).toBe('original')
    expect(classes()).toEqual([])
    media.dispatchEvent(Object.assign(new Event('change'), { matches: true }))
    await nextTick()
    expect(wrapper.text()).toBe('desktop')
    expect(classes()).toEqual(allClasses)
    for (const role of ['isAdmin', 'isObserver'] as const) {
      auth[role] = true
      await nextTick()
      expect(wrapper.text()).toBe('original')
      expect(classes()).toEqual([])
      auth[role] = false
      await nextTick()
      expect(wrapper.text()).toBe('desktop')
    }
    wrapper.unmount()
    expect(classes()).toEqual([])
  })

  it('respects both an explicit default-color preset and individual site palette overrides', async () => {
    const wrapper = mountPage()
    setThemePreset('teal')
    await nextTick()
    expect(classes()).toEqual(['simple-desktop'])
    setThemePreset(null)
    applySiteTheme({ theme_primary: 'blue' })
    await nextTick()
    expect(classes()).toEqual(['simple-desktop', 'simple-warm'])
    applySiteTheme({ theme_neutral: 'stone' })
    await nextTick()
    expect(classes()).toEqual(['simple-coral', 'simple-desktop'])
    wrapper.unmount()
  })
})
