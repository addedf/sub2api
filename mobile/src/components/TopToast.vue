<script setup lang="ts">
import { computed } from 'vue'
import { useToast, type ToastTone } from '@/composables/useToast'

const { toastState } = useToast()

const strokeColor = computed(() => {
  const map: Record<ToastTone, string> = {
    primary: 'var(--ac-primary)',
    success: 'var(--ac-success)',
    warning: 'var(--ac-warning)',
    danger: 'var(--ac-danger)',
    blue: 'var(--ac-blue)',
    pink: 'var(--ac-pink)',
  }
  return map[toastState.value.tone] || 'var(--ac-primary)'
})
</script>

<template>
  <Transition name="ac-toast">
    <div
      v-if="toastState.visible"
      :key="toastState.seq"
      class="ac-toast"
      role="status"
      aria-live="polite"
    >
      <svg
        v-if="toastState.tone === 'danger'"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        :stroke="strokeColor"
        stroke-width="2.2"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M12 8v5" />
        <circle cx="12" cy="16.5" r=".7" fill="currentColor" />
      </svg>
      <svg
        v-else
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        :stroke="strokeColor"
        stroke-width="2.2"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path d="m4 12.5 5 5L20 6.5" />
      </svg>
      <span class="ac-toast-msg">{{ toastState.message }}</span>
    </div>
  </Transition>
</template>

<style scoped>
.ac-toast {
  position: fixed;
  top: calc(58px + var(--ac-safe-top));
  left: 50%;
  transform: translateX(-50%);
  max-width: min(420px, calc(100vw - 32px));
  background: var(--ac-surface-raised);
  color: var(--ac-text);
  border: 1px solid var(--ac-border-strong);
  border-radius: 999px;
  box-shadow: var(--ac-shadow-overlay);
  padding: 9px 16px;
  font-size: 13px;
  font-weight: 500;
  display: flex;
  align-items: center;
  gap: 8px;
  z-index: var(--ac-z-toast);
  pointer-events: none;
}

.ac-toast-msg {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ac-toast-enter-active,
.ac-toast-leave-active {
  transition:
    opacity var(--ac-dur-base) var(--ac-ease-out),
    transform var(--ac-dur-base) var(--ac-ease-out);
}

.ac-toast-enter-from,
.ac-toast-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(-12px);
}

@media (prefers-reduced-motion: reduce) {
  .ac-toast-enter-active,
  .ac-toast-leave-active {
    transition-duration: 1ms;
  }
  .ac-toast-enter-from,
  .ac-toast-leave-to {
    transform: translateX(-50%);
  }
}
</style>
