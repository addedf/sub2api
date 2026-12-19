<script setup lang="ts">
import type { KeyVisualStatus } from '@/types/api'

withDefaults(
  defineProps<{
    status: KeyVisualStatus
    staticDot?: boolean
  }>(),
  {
    staticDot: false,
  }
)
</script>

<template>
  <i
    class="lamp"
    :class="[
      status === 'ok' ? 'lamp-ok' : status === 'warn' ? 'lamp-warn' : 'lamp-dead',
      staticDot ? 'lamp-static' : '',
    ]"
    aria-hidden="true"
  />
</template>
