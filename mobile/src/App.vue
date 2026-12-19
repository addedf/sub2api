<script setup lang="ts">
import { useThemeStore } from '@/stores/theme'
import TopToast from '@/components/TopToast.vue'

const themeStore = useThemeStore()
</script>

<template>
  <van-config-provider :theme="themeStore.vantTheme" class="app-root">
    <RouterView />
    <TopToast />
  </van-config-provider>
</template>
