<script setup lang="ts">
import { ref, watch } from 'vue'
import BottomSheet from './BottomSheet.vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/composables/useToast'
import { getErrorMessage } from '@/utils/error'

const props = defineProps<{
  show: boolean
}>()

const emit = defineEmits<{
  (e: 'update:show', value: boolean): void
}>()

const authStore = useAuthStore()
const { showSuccess, showError } = useToast()

const oldPwd = ref('')
const newPwd = ref('')
const confirmPwd = ref('')
const submitting = ref(false)

watch(
  () => props.show,
  (open) => {
    if (open) {
      oldPwd.value = ''
      newPwd.value = ''
      confirmPwd.value = ''
    }
  }
)

async function handleSubmit(): Promise<void> {
  if (newPwd.value.length < 8) {
    showError('新密码至少需要 8 位字符')
    return
  }
  if (newPwd.value !== confirmPwd.value) {
    showError('两次输入的新密码不一致')
    return
  }
  submitting.value = true
  try {
    await authStore.changePassword(oldPwd.value, newPwd.value)
    showSuccess('登录密码已更新')
    emit('update:show', false)
  } catch (err) {
    showError(getErrorMessage(err, '修改密码失败'))
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <BottomSheet :show="show" title="修改登录密码" @update:show="emit('update:show', $event)">
    <form class="sheet-form" @submit.prevent="handleSubmit">
      <div class="field">
        <label for="old-pwd">当前密码</label>
        <div class="input-box">
          <input id="old-pwd" v-model="oldPwd" type="password" placeholder="输入当前登录密码" required autocomplete="current-password" />
        </div>
      </div>
      <div class="field">
        <label for="new-pwd">新密码</label>
        <div class="input-box">
          <input id="new-pwd" v-model="newPwd" type="password" placeholder="至少 8 位字符" required autocomplete="new-password" />
        </div>
      </div>
      <div class="field">
        <label for="confirm-pwd">确认新密码</label>
        <div class="input-box">
          <input id="confirm-pwd" v-model="confirmPwd" type="password" placeholder="再次输入新密码" required autocomplete="new-password" />
        </div>
      </div>
      <button type="submit" class="btn btn-primary w-full press" :disabled="submitting">
        <span v-if="submitting" class="spinner" />
        <span>{{ submitting ? '保存中…' : '确认修改密码' }}</span>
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
</style>
