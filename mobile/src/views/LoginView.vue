<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { authAPI } from '@/api'
import { useAuthStore } from '@/stores/auth'
import { useThemeStore } from '@/stores/theme'
import { useToast } from '@/composables/useToast'
import { GOOGLE_FLOW_KEY, googleAuthorizationURL, mobileDestination, newGoogleFlow } from '@/utils/googleOAuth'
import GoogleMark from '@/components/GoogleMark.vue'
import { getErrorMessage } from '@/utils/error'
import ForgotPasswordSheet from '@/components/ForgotPasswordSheet.vue'
import TwoFactorSheet from '@/components/TwoFactorSheet.vue'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const themeStore = useThemeStore()
const { showSuccess, showError, showWarning } = useToast()

const email = ref('')
const password = ref('')
const showPwd = ref(false)
const agreed = ref(true)
const submitting = ref(false)
const wechatLoading = ref(false)
const googleLoading = ref(false)

const showForgot = ref(false)
const show2FA = ref(false)
const tempToken = ref('')
const maskedEmail = ref('')

function targetRedirect(): string {
  return mobileDestination(route.query.redirect)
}

async function handleGoogleOAuth(): Promise<void> {
  if (!agreed.value) {
    showWarning('请先阅读并勾选同意服务条款与隐私政策')
    return
  }
  googleLoading.value = true
  try {
    const flow = newGoogleFlow(targetRedirect())
    const url = await authAPI.startGoogleOAuth(flow.redirect)
    const allowLocal = import.meta.env.DEV && ['127.0.0.1', 'localhost'].includes(location.hostname)
    const destination = googleAuthorizationURL(url, allowLocal)
    sessionStorage.setItem(GOOGLE_FLOW_KEY, JSON.stringify(flow))
    location.assign(destination)
  } catch {
    sessionStorage.removeItem(GOOGLE_FLOW_KEY)
    googleLoading.value = false
    showError('无法启动 Google 登录，请稍后重试或使用邮箱登录')
  }
}

async function handleLogin(): Promise<void> {
  if (!agreed.value) {
    showWarning('请先阅读并勾选同意服务条款与隐私政策')
    return
  }
  const cleanEmail = email.value.trim()
  if (!cleanEmail || !password.value) {
    showWarning('请完整填写邮箱与登录密码')
    return
  }

  submitting.value = true
  try {
    const res = await authStore.login({ email: cleanEmail, password: password.value })
    if (authAPI.isTotp2FARequired(res)) {
      tempToken.value = res.temp_token
      maskedEmail.value = res.user_email_masked || cleanEmail
      show2FA.value = true
      return
    }
    showSuccess('欢迎回来，已进入移动工作台')
    await router.replace(targetRedirect())
  } catch (err) {
    showError(getErrorMessage(err, '登录失败，请检查账号或密码'))
  } finally {
    submitting.value = false
  }
}

async function onTwoFactorVerified(): Promise<void> {
  showSuccess('二步验证通过，欢迎回来')
  await router.replace(targetRedirect())
}

async function handleWeChatOAuth(): Promise<void> {
  wechatLoading.value = true
  try {
    const url = await authAPI.startWeChatOAuth(targetRedirect())
    window.location.href = url
  } catch (err) {
    showError(getErrorMessage(err, '无法启动微信登录，请稍后重试'))
    wechatLoading.value = false
  }
}

onMounted(() => {
  void authStore.loadPublicSettings(true)
  if (sessionStorage.getItem('auth_expired') === '1') {
    sessionStorage.removeItem('auth_expired')
    showWarning('登录状态已过期，请重新登录')
  }
})
</script>

<template>
  <section class="auth-wrap reveal">
    <div class="auth-top">
      <span class="badge-pill badge-coral">✨ Sub2API 移动版</span>
      <div class="auth-tools">
        <button
          type="button"
          class="icon-btn press"
          title="切换粉/橙/蓝主题色"
          aria-label="切换主题色"
          @click="themeStore.cycleAccent()"
        >
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="var(--ac-primary)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="13.5" cy="6.5" r=".5" fill="currentColor" />
            <circle cx="17.5" cy="10.5" r=".5" fill="currentColor" />
            <circle cx="8.5" cy="7.5" r=".5" fill="currentColor" />
            <circle cx="6.5" cy="12.5" r=".5" fill="currentColor" />
            <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.9 0 1.6-.7 1.6-1.6 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.9.7-1.6 1.6-1.6H16c3.3 0 6-2.7 6-6 0-4.9-4.5-8.6-10-8.6z" />
          </svg>
        </button>
        <button
          type="button"
          class="icon-btn press"
          title="切换明暗主题"
          aria-label="切换明暗主题"
          @click="themeStore.toggleDark()"
        >
          <svg v-if="!themeStore.dark" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z" />
          </svg>
          <svg v-else width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="var(--ac-accent)" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
          </svg>
        </button>
      </div>
    </div>

    <form class="card auth-form" @submit.prevent="handleLogin">
      <div class="field">
        <label for="login-email">邮箱账号</label>
        <div class="input-box">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <rect x="2" y="4" width="20" height="16" rx="3" />
            <path d="m22 7-10 6L2 7" />
          </svg>
          <input
            id="login-email"
            v-model="email"
            type="email"
            placeholder="输入注册邮箱"
            required
            autocomplete="email"
          />
        </div>
      </div>

      <div class="field">
        <label for="login-pwd">
          <span>登录密码</span>
          <button
            type="button"
            class="section-link press forgot-link"
            @click="showForgot = true"
          >
            忘记密码？
          </button>
        </label>
        <div class="input-box">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <rect x="4" y="11" width="16" height="10" rx="2" />
            <path d="M8 11V7a4 4 0 0 1 8 0v4" />
          </svg>
          <input
            id="login-pwd"
            v-model="password"
            :type="showPwd ? 'text' : 'password'"
            placeholder="输入登录密码"
            required
            autocomplete="current-password"
          />
          <button
            type="button"
            class="icon-btn press eye-btn"
            aria-label="显示或隐藏密码"
            @click="showPwd = !showPwd"
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          </button>
        </div>
      </div>

      <label class="agree-row">
        <input v-model="agreed" type="checkbox" class="agree-check" />
        <span>保持登录，并同意《服务条款》与《隐私政策》</span>
      </label>

      <button type="submit" class="btn btn-primary w-full press" :disabled="submitting || googleLoading || wechatLoading">
        <span v-if="submitting" class="spinner" />
        <span>{{ submitting ? '正在登录…' : '登录进入工作台' }}</span>
        <svg v-if="!submitting" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M5 12h14" />
          <path d="m13 6 6 6-6 6" />
        </svg>
      </button>
    </form>

    <div class="divider">或通过第三方账号快捷登录</div>

    <button
      v-if="authStore.publicSettings?.google_oauth_enabled"
      type="button"
      class="google-btn press"
      :disabled="googleLoading || wechatLoading || submitting"
      @click="handleGoogleOAuth"
    >
      <span v-if="googleLoading" class="spinner" />
      <GoogleMark v-else width="20" height="20" />
      {{ googleLoading ? '正在跳转 Google…' : '使用 Google 登录' }}
    </button>

    <button
      type="button"
      class="wechat-btn press"
      :disabled="wechatLoading || googleLoading || submitting"
      @click="handleWeChatOAuth"
    >
      <span v-if="wechatLoading" class="spinner" />
      <svg v-else width="19" height="19" viewBox="0 0 24 24" fill="currentColor">
        <path d="M8.5 4C4.9 4 2 6.4 2 9.4c0 1.7.9 3.2 2.4 4.2l-.6 2.1 2.2-1.1c.8.2 1.6.3 2.5.3.3 0 .5 0 .8-.1-.2-.6-.3-1.2-.3-1.8 0-3.2 3.1-5.8 7-5.8.3 0 .6 0 .9.1C16.2 5.3 12.7 4 8.5 4zm-2.2 3.5a.9.9 0 1 1 0 1.8.9.9 0 0 1 0-1.8zm4.4 0a.9.9 0 1 1 0 1.8.9.9 0 0 1 0-1.8zM16 8.5c-3.3 0-6 2.2-6 4.9s2.7 4.9 6 4.9c.7 0 1.4-.1 2.1-.3l1.9 1-.5-1.8c1.3-.9 2.5-2.2 2.5-3.8 0-2.7-2.7-4.9-6-4.9zm-2 3.1a.8.8 0 1 1 0 1.6.8.8 0 0 1 0-1.6zm4 0a.8.8 0 1 1 0 1.6.8.8 0 0 1 0-1.6z" />
      </svg>
      <span>{{ wechatLoading ? '正在跳转微信授权…' : '微信扫码登录' }}</span>
    </button>

    <p class="auth-footer">
      还没有账号？
      <RouterLink to="/register" class="section-link press register-link">
        立即免费注册 →
      </RouterLink>
    </p>

    <ForgotPasswordSheet v-model:show="showForgot" :initial-email="email" />
    <TwoFactorSheet
      v-model:show="show2FA"
      :temp-token="tempToken"
      :masked-email="maskedEmail"
      @verified="onTwoFactorVerified"
    />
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

.auth-wrap > * {
  flex-shrink: 0;
}

.auth-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.auth-tools {
  display: flex;
  gap: 2px;
}

.auth-form {
  display: flex;
  flex-direction: column;
  gap: 15px;
  margin-top: 8px;
}

.forgot-link {
  min-height: 24px;
  font-size: 12px;
}

.eye-btn {
  width: 34px;
  height: 34px;
}

.agree-row {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: var(--ac-text-secondary);
  cursor: pointer;
}

.agree-check {
  accent-color: var(--ac-primary);
  width: 16px;
  height: 16px;
}

.google-btn,
.wechat-btn {
  height: 46px;
  width: 100%;
  border-radius: 16px;
  border: 1px solid color-mix(in srgb, var(--ac-success) 28%, var(--ac-border));
  background: var(--ac-success-soft);
  color: var(--ac-success-text);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 600;
}

.google-btn {
  border: 1px solid var(--ac-border-strong);
  background: var(--ac-surface);
  color: var(--ac-text);
}

.auth-footer {
  text-align: center;
  font-size: 13px;
  color: var(--ac-text-secondary);
}

.register-link {
  font-weight: 600;
  text-decoration: none;
}
</style>
