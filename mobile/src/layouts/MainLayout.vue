<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useKeysStore } from '@/stores/keys'
import { useThemeStore } from '@/stores/theme'
import { getGreetingByHour } from '@/utils/format'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const keysStore = useKeysStore()
const themeStore = useThemeStore()

const activeTab = computed(() => String(route.meta.tab || 'home'))

const headerTitle = computed(() => {
  const tab = activeTab.value
  if (tab === 'home') return `${getGreetingByHour()}，${authStore.displayName.slice(0, 6)}`
  if (tab === 'keys') return '我的密钥'
  if (tab === 'usage') return '用量分析'
  if (tab === 'billing') {
    const seg = String(route.query.seg || 'billing')
    if (seg === 'redeem') return '兑换中心'
    if (seg === 'topup') return '在线充值'
    return '账单流水'
  }
  if (tab === 'profile') return '个人中心'
  return 'Sub2API'
})

const tabs = [
  { key: 'home', label: '首页', to: '/home' },
  { key: 'keys', label: '密钥', to: '/keys' },
  { key: 'usage', label: '用量', to: '/usage' },
  { key: 'billing', label: '账单', to: '/billing' },
  { key: 'profile', label: '我的', to: '/profile' },
]

function goTab(path: string): void {
  if (route.path !== path) {
    void router.push(path)
  }
}

onMounted(() => {
  void authStore.loadPublicSettings()
  if (authStore.isAuthenticated && !authStore.user) {
    void authStore.fetchProfile().catch(() => {})
  }
})
</script>

<template>
  <div class="app-shell">
    <header class="app-header">
      <h1>
        <span>{{ headerTitle }}</span>
        <small v-if="activeTab === 'keys' && keysStore.items.length > 0">{{ keysStore.items.length }}</small>
      </h1>
      <div class="header-actions">
        <button
          type="button"
          class="icon-btn press"
          title="切换暖橙 / 樱粉 / 晴蓝"
          aria-label="切换主题色"
          @click="themeStore.cycleAccent()"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--ac-primary)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="13.5" cy="6.5" r=".5" fill="currentColor" />
            <circle cx="17.5" cy="10.5" r=".5" fill="currentColor" />
            <circle cx="8.5" cy="7.5" r=".5" fill="currentColor" />
            <circle cx="6.5" cy="12.5" r=".5" fill="currentColor" />
            <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.9 0 1.6-.7 1.6-1.6 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.9.7-1.6 1.6-1.6H16c3.3 0 6-2.7 6-6 0-4.9-4.5-8.6-10-8.6z" />
          </svg>
        </button>
        <button
          type="button"
          class="icon-btn press"
          title="切换深浅模式"
          aria-label="切换深浅模式"
          @click="themeStore.toggleDark()"
        >
          <svg v-if="!themeStore.dark" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z" />
          </svg>
          <svg v-else width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--ac-accent)" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
          </svg>
        </button>
        <button
          type="button"
          class="icon-btn press"
          aria-label="个人中心"
          @click="goTab('/profile')"
        >
          <span class="avatar">{{ authStore.avatarInitial }}</span>
        </button>
      </div>
    </header>

    <main class="tab-views">
      <RouterView />
    </main>

    <nav class="tabbar" aria-label="主导航">
      <button
        v-for="tab in tabs"
        :key="tab.key"
        type="button"
        class="tab press"
        :class="{ active: activeTab === tab.key }"
        @click="goTab(tab.to)"
      >
        <svg v-if="tab.key === 'home'" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
          <path d="m3 10 9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
        </svg>
        <svg v-else-if="tab.key === 'keys'" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="7.5" cy="15.5" r="4.5" />
          <path d="m21 2-9.6 9.6" />
          <path d="m15.5 7.5 3 3L22 7l-3-3" />
        </svg>
        <svg v-else-if="tab.key === 'usage'" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
          <path d="M3 3v18h18" />
          <path d="m7 15 4-6 4 3 5-8" />
        </svg>
        <svg v-else-if="tab.key === 'billing'" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
          <path d="M20 12V8H6a2 2 0 0 1-2-2c0-1.1.9-2 2-2h12v4" />
          <path d="M4 6v14c0 1.1.9 2 2 2h14v-4" />
          <path d="M18 12a2 2 0 0 0-2 2c0 1.1.9 2 2 2h4v-4z" />
        </svg>
        <svg v-else width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
          <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
          <circle cx="12" cy="7" r="4" />
        </svg>
        <span>{{ tab.label }}</span>
      </button>
    </nav>
  </div>
</template>

<style scoped>
.app-shell {
  flex: 1;
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
}

.app-header {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: calc(var(--ac-header-h) + var(--ac-safe-top));
  padding: var(--ac-safe-top) 12px 0 16px;
  background: color-mix(in srgb, var(--ac-bg) 90%, transparent);
  backdrop-filter: blur(10px);
  z-index: var(--ac-z-header);
}

.app-header h1 {
  font-size: 21px;
  line-height: 1.3;
  font-weight: 600;
  letter-spacing: -0.02em;
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.app-header h1 small {
  font-size: 13px;
  font-weight: 500;
  color: var(--ac-text-tertiary);
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 2px;
}

.tab-views {
  flex: 1;
  overflow-y: auto;
  scrollbar-width: none;
  padding: 8px 16px 24px;
  -webkit-overflow-scrolling: touch;
}

.tab-views::-webkit-scrollbar {
  display: none;
}

.tabbar {
  flex: none;
  display: flex;
  align-items: stretch;
  justify-content: space-around;
  gap: 4px;
  padding: 6px 8px calc(6px + var(--ac-safe-bottom));
  background: color-mix(in srgb, var(--ac-surface-raised) 94%, transparent);
  border-top: 1px solid var(--ac-border);
  backdrop-filter: blur(10px);
  z-index: var(--ac-z-tabbar);
}

.tab {
  flex: 1;
  min-height: 46px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  border: none;
  background: none;
  color: var(--ac-text-tertiary);
  border-radius: 15px;
}

.tab span {
  font-size: 11px;
  font-weight: 500;
}

.tab.active {
  color: var(--ac-primary-soft-text);
  background: var(--ac-primary-soft);
}

.tab.active svg {
  color: var(--ac-primary);
}

.tab.active span {
  font-weight: 600;
}
</style>
