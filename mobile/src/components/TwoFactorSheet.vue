<script setup lang="ts">
import { ref, watch } from 'vue'
import BottomSheet from './BottomSheet.vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/composables/useToast'
import { getErrorMessage } from '@/utils/error'

const props = defineProps<{
  show: boolean
  tempToken: string
  maskedEmail?: string
}>()

const emit = defineEmits<{
  (e: 'update:show', value: boolean): void
  (e: 'verified'): void
}>()

const authStore = useAuthStore()
const { showError } = useToast()
const code = ref('')
const submitting = ref(false)

watch(
  () => props.show,
  (open) => {
    if (open) code.value = ''
  }
)

async function handleVerify(): Promise<void> {
  const clean = code.value.replace(/\D/g, '')
  if (clean.length < 6) {
    showError('请输入 6 位动态验证码')
    return
  }
  submitting.value = true
  try {
    await authStore.login2FA({
      temp_token: props.tempToken,
      totp_code: clean,
    })
    emit('update:show', false)
    emit('verified')
  } catch (err) {
    showError(getErrorMessage(err, '二步验证码无效，请重试'))
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <BottomSheet :show="show" title="二步验证 (2FA)" @update:show="emit('update:show', $event)">
    <form class="sheet-form" @submit.prevent="handleVerify">
      <p class="hint">
        账号 <b v-if="maskedEmail">{{ maskedEmail }}</b> 已开启二步验证，请输入验证器中的 6 位动态口令。
      </p>
      <div class="field">
        <label for="totp-code">6 位动态验证码</label>
        <div class="input-box">
          <input
            id="totp-code"
            v-model="code"
            type="text"
            inputmode="numeric"
            maxlength="6"
            placeholder="000000"
            class="mono"
            required
          />
        </div>
      </div>
      <button type="submit" class="btn btn-primary w-full press" :disabled="submitting">
        <span v-if="submitting" class="spinner" />
        <span>{{ submitting ? '验证中…' : '确认登录' }}</span>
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
  font-size: 13px;
  color: var(--ac-text-secondary);
  line-height: 1.5;
}
</style>
