<script setup lang="ts">
defineProps<{
  show: boolean
  title: string
}>()

const emit = defineEmits<{
  (e: 'update:show', value: boolean): void
}>()

function close(): void {
  emit('update:show', false)
}
</script>

<template>
  <van-popup
    :show="show"
    position="bottom"
    round
    safe-area-inset-bottom
    teleport="body"
    :duration="0.25"
    :style="{ maxHeight: '88dvh', maxWidth: '480px', left: 0, right: 0, margin: '0 auto' }"
    @update:show="emit('update:show', $event)"
  >
    <div class="sheet-body">
      <div class="sheet-handle" />
      <div class="sheet-head">
        <h3>{{ title }}</h3>
        <button type="button" class="icon-btn press sheet-close" aria-label="关闭" @click="close">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      </div>
      <div class="sheet-content">
        <slot />
      </div>
    </div>
  </van-popup>
</template>

<style scoped>
.sheet-body {
  padding: 10px 18px calc(20px + var(--ac-safe-bottom));
  display: flex;
  flex-direction: column;
  gap: 14px;
  max-height: 86dvh;
  overflow-y: auto;
  background: var(--ac-surface-raised);
  color: var(--ac-text);
}

.sheet-handle {
  width: 38px;
  height: 4px;
  border-radius: 999px;
  background: var(--ac-border-strong);
  margin: 2px auto 2px;
  flex: none;
}

.sheet-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.sheet-head h3 {
  font-size: 18px;
  font-weight: 600;
  color: var(--ac-text);
}

.sheet-close {
  width: 38px;
  height: 38px;
}

.sheet-content {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
</style>
