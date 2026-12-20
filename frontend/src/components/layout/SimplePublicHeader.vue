<template>
  <header class="public-header">
    <router-link to="/home" class="flex min-w-0 items-center gap-2.5 text-base font-bold tracking-tight">
      <img :src="siteLogo || '/logo.svg'" alt="" class="h-7 w-7 shrink-0 rounded-md object-contain" />
      <span class="truncate">{{ siteName }}</span>
    </router-link>
    <nav class="flex shrink-0 items-center gap-3.5 text-sm">
      <slot />
      <div class="public-settings">
        <button
          type="button"
          class="grid h-8 w-9 place-items-center rounded-full"
          :title="isDark ? t('home.switchToLight') : t('home.switchToDark')"
          @click="toggle"
        >
          <Icon :name="isDark ? 'sun' : 'moon'" size="sm" />
        </button>
        <ThemePicker class="public-theme">
          <span class="h-3 w-3 rounded-full bg-primary-500 ring-4 ring-primary-500/15"></span>
          {{ t('home.palette') }}
          <Icon name="chevronDown" size="xs" />
        </ThemePicker>
        <LocaleSwitcher />
      </div>
      <slot name="action" />
    </nav>
  </header>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import LocaleSwitcher from '@/components/common/LocaleSwitcher.vue'
import Icon from '@/components/icons/Icon.vue'
import { useSiteColorMode } from '@/composables/useSiteTheme'
import ThemePicker from './ThemePicker.vue'

defineProps<{ siteName: string; siteLogo: string }>()
const { t } = useI18n()
const { isDark, toggle } = useSiteColorMode()
</script>

<style scoped>
.public-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 2rem;
  position: relative;
  z-index: 30;
  margin: 0 auto;
  width: min(1112px, calc(100% - 5rem));
  min-height: 60px;
  color: var(--signal-text);
}
.public-settings {
  display: flex;
  align-items: center;
  padding: 2px 7px;
  border: 1px solid var(--signal-line);
  border-radius: 999px;
  background: color-mix(in srgb, var(--signal-surface) 84%, transparent);
  color: var(--signal-muted);
}
.public-settings > button:hover { background: var(--simple-soft); }
.public-theme {
  padding: 0 4px;
  margin: 0 4px;
  border-inline: 1px solid var(--signal-line);
}
.public-theme :deep(> button) {
  width: auto;
  height: 32px;
  padding-inline: 10px;
  display: flex;
  gap: 8px;
  align-items: center;
  font-size: 13px;
}
</style>
