<template>
  <nav class="auth-tabs">
    <span v-if="page === 'login'" aria-current="page">{{ t('auth.signIn') }}</span>
    <router-link v-else :to="alternate">{{ t('auth.signIn') }}</router-link>
    <span v-if="page === 'register'" aria-current="page">{{ t('auth.signUp') }}</span>
    <router-link v-else :to="alternate">{{ t('auth.signUp') }}</router-link>
  </nav>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import type { RouteLocationRaw } from 'vue-router'

defineProps<{ page: 'login' | 'register'; alternate: RouteLocationRaw }>()
const { t } = useI18n()
</script>

<style scoped>
.auth-tabs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  border-radius: 999px;
  padding: 4px;
  background: var(--signal-bg);
  border: 1px solid var(--signal-line);
  color: var(--signal-muted);
  font-size: 14px;
  text-align: center;
}
.auth-tabs > * {
  padding: 6px 12px;
  line-height: 22px;
  border-radius: inherit;
}
.auth-tabs [aria-current] {
  background: var(--signal-surface);
  color: var(--signal-text);
  font-weight: 600;
  box-shadow: var(--simple-shadow);
}
.auth-tabs a:hover { color: var(--signal-accent); }
</style>
