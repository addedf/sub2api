<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import { useRouter } from 'vue-router'
import { authAPI } from '@/api'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/composables/useToast'
import { getErrorMessage } from '@/utils/error'

const router = useRouter()
const authStore = useAuthStore()
const { showSuccess, showError, showWarning, showToast } = useToast()

const username = ref('')
const email = ref('')
const verifyCode = ref('')
const password = ref('')
const countdown = ref(0)
const sendingCode = ref(false)
const submitting = ref(false)

let timer: number | undefined

function startCountdown(seconds = 60): void {
  countdown.value = seconds
  if (timer) window.clearInterval(timer)
  timer = window.setInterval(() => {
    countdown.value -= 1
    if (countdown.value <= 0) {
      countdown.value = 0
      if (timer) window.clearInterval(timer)
    }
  }, 1000)
}

async function handleSendCode(): Promise<void> {
  const cleanEmail = email.value.trim()
  if (!cleanEmail || !cleanEmail.includes('@')) {
    showWarning('请先输入正确的邮箱地址')
    return
  }
  sendingCode.value = true
  try {
    const res = await authAPI.sendVerifyCode({ email: cleanEmail })
    startCountdown(res.countdown || 60)
    showToast('验证码已发送至您的邮箱', 'pink')
  } catch (err) {
    showError(getErrorMessage(err, '发送验证码失败'))
  } finally {
    sendingCode.value = false
  }
}

async function handleRegister(): Promise<void> {
  const cleanEmail = email.value.trim()
  const cleanCode = verifyCode.value.trim()
  if (password.value.length < 8) {
    showWarning('登录密码至少需要 8 位字符')
    return
  }
  submitting.value = true
  try {
    await authStore.register({
      username: username.value.trim() || undefined,
      email: cleanEmail,
      verify_code: cleanCode,
      password: password.value,
    })
    showSuccess('🎉 注册成功，欢迎进入移动工作台')
    await router.replace('/home')
  } catch (err) {
    showError(getErrorMessage(err, '注册失败，请检查表单信息'))
  } finally {
    submitting.value = false
  }
}

onBeforeUnmount(() => {
  if (timer) window.clearInterval(timer)
})
</script>

<template>
  <section class="auth-wrap reveal">
    <div class="auth-top">
      <RouterLink to="/login" class="btn btn-ghost btn-sm press back-link">
        ← 返回登录
      </RouterLink>
      <span class="badge-pill badge-pink">✨ 邮箱快捷注册</span>
    </div>

    <form class="card auth-form" @submit.prevent="handleRegister">
      <div class="field">
        <label for="reg-name">昵称</label>
        <div class="input-box">
          <input
            id="reg-name"
            v-model="username"
            type="text"
            placeholder="如：暖阳开发者"
            required
          />
        </div>
      </div>

      <div class="field">
        <label for="reg-email">邮箱地址</label>
        <div class="input-box">
          <input
            id="reg-email"
            v-model="email"
            type="email"
            placeholder="name@example.com"
            required
            autocomplete="email"
          />
        </div>
      </div>

      <div class="field">
        <label for="reg-code">邮箱验证码</label>
        <div class="code-row">
          <div class="input-box code-input-wrap">
            <input
              id="reg-code"
              v-model="verifyCode"
              type="text"
              inputmode="numeric"
              maxlength="6"
              placeholder="6 位验证码"
              required
              autocomplete="one-time-code"
            />
          </div>
          <button
            type="button"
            class="btn btn-soft-pink press code-btn"
            :disabled="countdown > 0 || sendingCode"
            @click="handleSendCode"
          >
            <span v-if="sendingCode" class="spinner" />
            <span v-else>{{ countdown > 0 ? `${countdown}s` : '获取验证码' }}</span>
          </button>
        </div>
      </div>

      <div class="field">
        <label for="reg-pwd">设置密码</label>
        <div class="input-box">
          <input
            id="reg-pwd"
            v-model="password"
            type="password"
            placeholder="至少 8 位字符"
            minlength="8"
            required
            autocomplete="new-password"
          />
        </div>
      </div>

      <button type="submit" class="btn btn-primary w-full press submit-btn" :disabled="submitting">
        <span v-if="submitting" class="spinner" />
        <span>{{ submitting ? '正在创建账号…' : '注册并进入首页' }}</span>
      </button>
    </form>
  </section>
</template>

<style scoped>
.auth-wrap {
  flex: 1;
  overflow-y: auto;
  scrollbar-width: none;
  padding: calc(20px + var(--ac-safe-top)) 18px calc(28px + var(--ac-safe-bottom));
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.auth-wrap::-webkit-scrollbar {
  display: none;
}

.auth-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.back-link {
  text-decoration: none;
}

.auth-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin-top: 4px;
}

.code-row {
  display: flex;
  gap: 8px;
}

.code-input-wrap {
  flex: 1;
}

.code-btn {
  flex: none;
  padding: 0 14px;
  font-size: 13px;
  min-width: 108px;
}

.submit-btn {
  margin-top: 4px;
}
</style>
