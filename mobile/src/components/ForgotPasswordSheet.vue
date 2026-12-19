<script setup lang="ts">
import { ref, watch } from 'vue'
import BottomSheet from './BottomSheet.vue'
import { authAPI } from '@/api'
import { useToast } from '@/composables/useToast'
import { getErrorMessage } from '@/utils/error'

const props = defineProps<{
  show: boolean
  initialEmail?: string
}>()

const emit = defineEmits<{
  (e: 'update:show', value: boolean): void
}>()

const { showSuccess, showError } = useToast()
const email = ref(props.initialEmail || '')
const submitting = ref(false)

watch(
  () => props.show,
  (open) => {
    if (open && props.initialEmail) {
      email.value = props.initialEmail
    }
  }
)

async function handleSubmit(): Promise<void> {
  const target = email.value.trim()
  if (!target) {
    showError('请输入注册邮箱')
    return
  }
  submitting.value = true
  try {
    await authAPI.forgotPassword({ email: target })
    showSuccess(`重置链接已发送至 ${target}`)
    emit('update:show', false)
  } catch (err) {
    showError(getErrorMessage(err, '发送重置邮件失败'))
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <BottomSheet :show="show" title="找回登录密码" @update:show="emit('update:show', $event)">
    <form class="sheet-form" @submit.prevent="handleSubmit">
      <div class="field">
        <label for="forgot-email">注册邮箱</label>
        <div class="input-box">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <rect x="2" y="4" width="20" height="16" rx="3" />
            <path d="m22 7-10 6L2 7" />
          </svg>
          <input
            id="forgot-email"
            v-model="email"
            type="email"
            placeholder="name@example.com"
            required
            autocomplete="email"
          />
        </div>
      </div>
      <p class="hint">我们将向该邮箱发送密码重置邮件，请留意收件箱或垃圾邮件。</p>
      <button type="submit" class="btn btn-primary w-full press" :disabled="submitting">
        <span v-if="submitting" class="spinner" />
        <span>{{ submitting ? '发送中…' : '发送重置邮件' }}</span>
      </button>
    </form>
  </BottomSheet>
</template>

<style scoped>
.sheet-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.hint {
  font-size: 12px;
  color: var(--ac-text-tertiary);
  line-height: 1.5;
}
</style>
