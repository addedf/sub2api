import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { showAppToast } from '@/composables/useToast'

export type AccentPreset = 'coral' | 'pink' | 'blue'

const ACCENT_STORAGE_KEY = 'sub2api_mobile_accent'
const DARK_STORAGE_KEY = 'sub2api_mobile_dark'

const ACCENTS: AccentPreset[] = ['coral', 'pink', 'blue']

export const ACCENT_LABELS: Record<AccentPreset, string> = {
  coral: '🍊 珊瑚暖橙',
  pink: '🌸 樱花蜜粉',
  blue: '🌤 晴空微风蓝',
}

export const useThemeStore = defineStore('theme', () => {
  const savedAccent = (localStorage.getItem(ACCENT_STORAGE_KEY) as AccentPreset | null) || 'coral'
  const accent = ref<AccentPreset>(ACCENTS.includes(savedAccent) ? savedAccent : 'coral')
  const dark = ref<boolean>(localStorage.getItem(DARK_STORAGE_KEY) === '1')

  const vantTheme = computed<'light' | 'dark'>(() => (dark.value ? 'dark' : 'light'))

  function applyToDom(): void {
    const root = document.documentElement
    root.setAttribute('data-accent', accent.value)
    root.classList.toggle('dark', dark.value)
    const metaTheme = document.querySelector('meta[name="theme-color"]')
    if (metaTheme) {
      metaTheme.setAttribute('content', dark.value ? '#1D1718' : '#FFF8F3')
    }
  }

  function setAccent(next: AccentPreset, silent = false): void {
    accent.value = next
    localStorage.setItem(ACCENT_STORAGE_KEY, next)
    applyToDom()
    if (!silent) {
      showAppToast(`已切换主题色：${ACCENT_LABELS[next]}`, 'primary')
    }
  }

  function cycleAccent(): void {
    const idx = ACCENTS.indexOf(accent.value)
    const next = ACCENTS[(idx + 1) % ACCENTS.length]
    setAccent(next)
  }

  function setDark(isDark: boolean, silent = false): void {
    dark.value = isDark
    localStorage.setItem(DARK_STORAGE_KEY, isDark ? '1' : '0')
    applyToDom()
    if (!silent) {
      showAppToast(isDark ? '已切换到暖夜暗色模式' : '已切换到暖阳浅色模式', 'primary')
    }
  }

  function toggleDark(): void {
    setDark(!dark.value)
  }

  applyToDom()

  return {
    accent,
    dark,
    vantTheme,
    applyToDom,
    setAccent,
    cycleAccent,
    setDark,
    toggleDark,
  }
})
