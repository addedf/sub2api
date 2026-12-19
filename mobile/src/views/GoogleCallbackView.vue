<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { authAPI } from '@/api'
import GoogleMark from '@/components/GoogleMark.vue'
import { useAuthStore } from '@/stores/auth'
import { GOOGLE_FLOW_KEY, readGoogleFlow, takeGoogleCallback } from '@/utils/googleOAuth'
import type { OAuthTokens } from '@/types/api'

const router = useRouter()
const auth = useAuthStore()
const flow = readGoogleFlow(sessionStorage.getItem(GOOGLE_FLOW_KEY))
const expired = '本次登录已失效，请返回登录页重新授权。'
const failure = ref('')
const email = ref('')
const password = ref('')
const confirm = ref('')
const invitation = ref('')
const inviteRequired = ref(false)
const validation = ref('')
const saving = ref(false)

function stop(message: string) {
  sessionStorage.removeItem(GOOGLE_FLOW_KEY)
  failure.value = message
}

function currentFlow() {
  return flow && readGoogleFlow(sessionStorage.getItem(GOOGLE_FLOW_KEY))?.redirect === flow.redirect
}

async function finish(tokens: OAuthTokens) {
  if (!flow || !currentFlow()) return stop(expired)
  try {
    await auth.loginWithGoogle(tokens)
    sessionStorage.removeItem(GOOGLE_FLOW_KEY)
    await router.replace(flow.destination)
  } catch {
    stop('无法确认登录账号，请重试或使用邮箱登录。')
  }
}

onMounted(async () => {
  const params = takeGoogleCallback()
  if (!flow) return stop(expired)
  const error = params.get('error')?.toLowerCase()
  if (error === 'provider_error' || error === 'access_denied') return stop('未完成 Google 授权，你可以重新登录。')
  if (error === 'registration_disabled') return stop('暂未开放注册，请使用已有账号登录。')
  if (error) return stop('Google 登录失败，请重试或使用邮箱登录。')

  const access = params.get('access_token')
  if (access) {
    if (params.get('redirect') !== flow.redirect) return stop(expired)
    const expires = Number(params.get('expires_in'))
    return finish({
      access_token: access,
      refresh_token: params.get('refresh_token') || undefined,
      expires_in: Number.isFinite(expires) && expires > 0 ? expires : undefined,
      token_type: 'Bearer',
    })
  }

  try {
    const pending = await authAPI.exchangeGoogleRegistration()
    if (pending.provider !== 'google' || pending.redirect !== flow.redirect ||
        !['registration_completion_required', 'invitation_required'].includes(pending.error)) {
      return stop(expired)
    }
    const settings = await auth.loadPublicSettings()
    if (settings?.registration_enabled === false) {
      failure.value = '暂未开放注册，请使用已有账号登录。'
      return
    }
    inviteRequired.value = pending.invitation_required === true || pending.error === 'invitation_required'
    email.value = pending.resolved_email || pending.email || ''
    if (!email.value) stop(expired)
  } catch {
    stop(expired)
  }
})

async function complete() {
  if (saving.value) return
  if (!currentFlow()) return stop(expired)
  if (password.value.length < 8) {
    validation.value = '密码至少需要 8 个字符'
    return
  }
  if (password.value !== confirm.value) {
    validation.value = '两次输入的密码不一致'
    return
  }
  if (inviteRequired.value && !invitation.value.trim()) {
    validation.value = '请输入邀请码'
    return
  }
  validation.value = ''
  saving.value = true
  try {
    const tokens = await authAPI.completeGoogleRegistration(password.value, invitation.value.trim() || undefined)
    await finish(tokens)
  } catch (err) {
    const reason = (err as { reason?: string }).reason
    if (reason === 'REGISTRATION_DISABLED') return stop('暂未开放注册，请使用已有账号登录。')
    if (reason?.includes('INVITATION')) validation.value = '请检查邀请码是否有效'
    else stop('注册未完成，请重新发起 Google 登录。')
  } finally {
    saving.value = false
  }
}

function back() {
  sessionStorage.removeItem(GOOGLE_FLOW_KEY)
  router.replace('/login')
}
</script>

<template>
  <main class="callback">
    <section class="card auth-card reveal" aria-live="polite">
      <GoogleMark width="30" height="30" />
      <template v-if="failure">
        <h1>Google 登录未完成</h1>
        <p role="alert">{{ failure }}</p>
      </template>
      <template v-else-if="email">
        <h1>完成注册</h1>
        <p>{{ email }} 已通过 Google 验证。请为 Sub2API 设置独立的登录密码。</p>
        <form @submit.prevent="complete">
          <div class="field">
            <label for="google-password">Sub2API 密码</label>
            <div class="input-box">
              <input id="google-password" v-model="password" type="password" autocomplete="new-password" placeholder="至少 8 个字符" required />
            </div>
          </div>
          <div class="field">
            <label for="google-confirm">确认密码</label>
            <div class="input-box">
              <input id="google-confirm" v-model="confirm" type="password" autocomplete="new-password" placeholder="再次输入密码" required />
            </div>
          </div>
          <div v-if="inviteRequired" class="field">
            <label for="google-invitation">邀请码</label>
            <div class="input-box">
              <input id="google-invitation" v-model="invitation" autocomplete="off" required />
            </div>
          </div>
          <p v-if="validation" role="alert">{{ validation }}</p>
          <button type="submit" class="btn btn-primary press" :disabled="saving">{{ saving ? '正在注册…' : '注册并登录' }}</button>
        </form>
      </template>
      <p v-else>正在确认 Google 登录…</p>
      <button v-if="failure || email" type="button" class="btn press" :disabled="saving" @click="back">返回登录页</button>
    </section>
  </main>
</template>

<style scoped>
.callback {
  height: 100%;
  overflow-y: auto;
  padding: max(48px, env(safe-area-inset-top)) 20px max(24px, env(safe-area-inset-bottom));
}
.auth-card, form {
  display: grid;
  gap: 16px;
}
.auth-card {
  max-width: 440px;
  margin: auto;
  padding: 24px;
}
h1 { font-size: 22px; }
p { color: var(--ac-text-secondary); line-height: 1.6; overflow-wrap: anywhere; }
[role='alert'] { color: var(--ac-danger, var(--ac-text)); }
</style>
