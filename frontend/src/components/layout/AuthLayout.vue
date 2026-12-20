<template>
  <div :class="simpleDesktop ? 'simple-auth' : 'relative flex min-h-screen items-center justify-center overflow-hidden p-4'">
    <SimplePublicHeader v-if="simpleDesktop" :site-name="siteName" :site-logo="siteLogo">
      <template #action>
        <router-link to="/home" class="auth-home-link">{{ t('home.backToHome') }}</router-link>
      </template>
    </SimplePublicHeader>
    <!-- Background -->
    <div
      v-else
      class="absolute inset-0 bg-gradient-to-br from-gray-50 via-primary-50/30 to-gray-100 dark:from-dark-950 dark:via-dark-900 dark:to-dark-950"
    ></div>

    <!-- Decorative Elements -->
    <div v-if="!simpleDesktop" class="pointer-events-none absolute inset-0 overflow-hidden">
      <!-- Gradient Orbs -->
      <div
        class="absolute -right-40 -top-40 h-80 w-80 rounded-full bg-primary-400/20 blur-3xl"
      ></div>
      <div
        class="absolute -bottom-40 -left-40 h-80 w-80 rounded-full bg-primary-500/15 blur-3xl"
      ></div>
      <div
        class="absolute left-1/2 top-1/2 h-96 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary-300/10 blur-3xl"
      ></div>

      <!-- Grid Pattern -->
      <div
        class="absolute inset-0 bg-[linear-gradient(rgba(20,184,166,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(20,184,166,0.03)_1px,transparent_1px)] bg-[size:64px_64px]"
      ></div>
    </div>

    <!-- Content Container -->
    <div :class="simpleDesktop ? 'auth-content' : 'relative z-10 w-full max-w-md'">
      <!-- Logo/Brand -->
      <div v-if="!simpleDesktop" class="mb-8 text-center">
        <!-- Custom Logo or Default Logo -->
        <template v-if="settingsLoaded">
          <div
            class="mb-4 inline-flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl shadow-lg shadow-primary-500/30"
          >
            <img :src="siteLogo || '/logo.svg'" alt="Logo" class="h-full w-full object-contain" />
          </div>
          <h1 class="text-gradient mb-2 text-3xl font-bold">
            {{ siteName }}
          </h1>
          <p class="text-sm text-gray-500 dark:text-dark-400">
            {{ siteSubtitle }}
          </p>
        </template>
      </div>

      <!-- Card Container -->
      <div :class="simpleDesktop ? 'auth-card' : 'card-glass rounded-2xl p-8 shadow-glass'">
        <slot />
      </div>

      <!-- Footer Links -->
      <div v-if="!simpleDesktop || $slots.footer" class="mt-6 text-center text-sm">
        <slot name="footer" />
      </div>

      <!-- Copyright -->
      <div v-if="!simpleDesktop" class="mt-8 text-center text-xs text-gray-400 dark:text-dark-500">
        &copy; {{ currentYear }} {{ siteName }}. All rights reserved.
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useSimpleDesktop } from '@/composables/useSimpleDesktop'
import SimplePublicHeader from './SimplePublicHeader.vue'
import { useAppStore } from '@/stores'
import { sanitizeUrl } from '@/utils/url'

const { t } = useI18n()
const appStore = useAppStore()
const simpleDesktop = useSimpleDesktop()

const siteName = computed(() => appStore.siteName || 'Sub2API')
const siteLogo = computed(() => sanitizeUrl(appStore.siteLogo || '', { allowRelative: true, allowDataUrl: true }))
const siteSubtitle = computed(() => appStore.cachedPublicSettings?.site_subtitle || 'Subscription to API Conversion Platform')
const settingsLoaded = computed(() => appStore.publicSettingsLoaded)

const currentYear = computed(() => new Date().getFullYear())

onMounted(() => {
  appStore.fetchPublicSettings()
})
</script>

<style scoped>
.text-gradient {
  @apply bg-gradient-to-r from-primary-600 to-primary-500 bg-clip-text text-transparent;
}

.simple-auth {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  position: relative;
  color: var(--signal-text);
  background:
    radial-gradient(ellipse 41% 62% at 80% -10%, rgb(var(--c-primary-400) / 24%), transparent 80%),
    radial-gradient(ellipse 42% 45% at 2% 10%, rgb(var(--c-primary-300) / 9%), transparent),
    var(--signal-bg);
}
.simple-auth::before {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  --grid: color-mix(in srgb, var(--signal-text) 5%, transparent);
  background-image:
    linear-gradient(90deg, var(--grid) 1px, transparent 1px),
    linear-gradient(var(--grid) 1px, transparent 1px);
  background-size: 88px 88px;
  mask-image: linear-gradient(black, transparent 50%);
}
.auth-home-link {
  padding: .4rem 1.2rem;
  background: var(--signal-surface);
  border: 1px solid var(--signal-line);
  border-radius: 999px;
  font-weight: 500;
}
.auth-home-link:hover { color: var(--signal-accent); }
.auth-content {
  position: relative;
  width: 420px;
  margin: auto;
  padding: 32px 0 92px;
}
.auth-card {
  padding: 32px;
  border-radius: 16px;
  border: 1px solid var(--signal-line);
  background: var(--signal-surface);
  box-shadow: var(--simple-shadow), 0 28px 52px -24px rgb(65 35 23 / 26%);
  overflow-wrap: anywhere;
}
.auth-card :deep(.input) { min-height: 43px; }
.auth-card :deep(.input-label) { font-size: 13px; margin-bottom: 10px; }
.auth-card :deep(form > .btn[type='submit']) {
  min-height: 44px;
  border-radius: 999px;
}
</style>
