<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { animateNumber } from '@/utils/motion'

const props = withDefaults(
  defineProps<{
    value: number
    decimals?: number
    duration?: number
  }>(),
  {
    decimals: 2,
    duration: 750,
  }
)

const displayValue = ref(0)
let stopAnim: (() => void) | null = null

function run(from: number, to: number): void {
  if (stopAnim) stopAnim()
  stopAnim = animateNumber(from, to, (v) => {
    displayValue.value = v
  }, props.duration)
}

onMounted(() => {
  run(0, Number(props.value || 0))
})

watch(
  () => props.value,
  (next, prev) => {
    run(Number(prev || 0), Number(next || 0))
  }
)

onBeforeUnmount(() => {
  if (stopAnim) stopAnim()
})

function formatted(): string {
  return Number(displayValue.value || 0).toLocaleString('zh-CN', {
    minimumFractionDigits: props.decimals,
    maximumFractionDigits: props.decimals,
  })
}
</script>

<template>
  <span class="tabular-nums">{{ formatted() }}</span>
</template>
