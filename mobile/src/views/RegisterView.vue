<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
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
const settingsLoaded = ref(false)

const registrationClosed = computed(
  () => settingsLoaded.value && authStore.publicSettings?.registration_enabled === false
)
const emailVerifyEnabled = computed(
  () => authStore.publicSettings?.email_verify_enabled === true
)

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
  if (registrationClosed.value) {
    showWarning('当前站点暂未开放新用户注册，请先在后台开启开放注册')
    return
  }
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
  if (registrationClosed.value) {
    showWarning('当前站点暂未开放新用户注册，请返回登录')
    return
  }
  const cleanEmail = email.value.trim()
  const cleanCode = verifyCode.value.trim()
  if (emailVerifyEnabled.value && !cleanCode) {
    showWarning('请先获取并填写 6 位邮箱验证码')
    return
  }
  if (password.value.length < 8) {
    showWarning('登录密码至少需要 8 位字符')
    return
  }
  submitting.value = true
  try {
    await authStore.register({
      username: username.value.trim() || undefined,
      email: cleanEmail,
      verify_code: emailVerifyEnabled.value ? cleanCode : undefined,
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

onMounted(async () => {
  await authStore.loadPublicSettings(true)
  settingsLoaded.value = true
})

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
      <span class="badge-pill" :class="registrationClosed ? 'badge-amber' : 'badge-pink'">
        {{ registrationClosed ? '🔒 暂未开放注册' : '✨ 邮箱快捷注册' }}
      </span>
    </div>

    <div v-if="registrationClosed" class="card closed-banner">
      <div class="closed-title">当前站点已关闭自助注册</div>
      <p class="closed-desc">
        后端配置 <code>registration_enabled = false</code>。你可以直接使用已有账号登录，或由管理员在后台「系统设置 → 注册设置」中开启开放注册。
      </p>
      <RouterLink to="/login" class="btn btn-primary btn-sm press back-link" style="margin-top: 4px">
        前往登录页
      </RouterLink>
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
            :disabled="registrationClosed"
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
            :disabled="registrationClosed"
            required
            autocomplete="email"
          />
        </div>
      </div>

      <div v-if="emailVerifyEnabled" class="field">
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
              :disabled="registrationClosed"
              required
              autocomplete="one-time-code"
            />
          </div>
          <button
            type="button"
            class="btn btn-soft-pink press code-btn"
            :disabled="countdown > 0 || sendingCode || registrationClosed"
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
            :disabled="registrationClosed"
            required
            autocomplete="new-password"
          />
        </div>
      </div>

      <button
        type="submit"
        class="btn btn-primary w-full press submit-btn"
        :disabled="submitting || registrationClosed"
      >
        <span v-if="submitting" class="spinner" />
        <span>{{ registrationClosed ? '当前暂未开放注册' : submitting ? '正在创建账号…' : '注册并进入首页' }}</span>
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

.closed-banner {
  background: var(--ac-surface-warm);
  border-color: color-mix(in srgb, var(--ac-warning) 35%, var(--ac-border));
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
}

.closed-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--ac-warning-text);
}

.closed-desc {
  font-size: 12px;
  line-height: 1.55;
  color: var(--ac-text-secondary);
}

.closed-desc code {
  font-family: var(--font-mono);
  font-size: 11px;
  background: var(--ac-surface);
  padding: 1px 5px;
  border-radius: 6px;
}
</style>
