<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { showConfirmDialog } from 'vant'
import { useAuthStore } from '@/stores/auth'
import { useBillingStore } from '@/stores/billing'
import { useKeysStore } from '@/stores/keys'
import { useThemeStore } from '@/stores/theme'
import { useUsageStore } from '@/stores/usage'
import { useToast } from '@/composables/useToast'
import { getErrorMessage } from '@/utils/error'
import BottomSheet from '@/components/BottomSheet.vue'
import ConnectHubSheet from '@/components/ConnectHubSheet.vue'
import ChangePasswordSheet from '@/components/ChangePasswordSheet.vue'

const router = useRouter()
const authStore = useAuthStore()
const keysStore = useKeysStore()
const usageStore = useUsageStore()
const billingStore = useBillingStore()
const themeStore = useThemeStore()
const { showSuccess, showError } = useToast()

const showConnect = ref(false)
const showChangePwd = ref(false)
const showEditProfile = ref(false)

const editUsername = ref('')
const savingProfile = ref(false)
const togglingAlert = ref(false)

const alertEnabled = computed(() => Boolean(authStore.user?.balance_notify_enabled))
const alertThreshold = computed(() => authStore.user?.balance_notify_threshold ?? 20)

function openEditProfile(): void {
  editUsername.value = authStore.displayName
  showEditProfile.value = true
}

async function saveProfile(): Promise<void> {
  const clean = editUsername.value.trim()
  if (!clean) {
    showError('昵称不能为空')
    return
  }
  savingProfile.value = true
  try {
    await authStore.updateProfile({ username: clean })
    showSuccess('个人资料已更新')
    showEditProfile.value = false
  } catch (err) {
    showError(getErrorMessage(err, '更新昵称失败'))
  } finally {
    savingProfile.value = false
  }
}

async function toggleBalanceAlert(): Promise<void> {
  if (togglingAlert.value) return
  togglingAlert.value = true
  const next = !alertEnabled.value
  try {
    await authStore.updateProfile({
      balance_notify_enabled: next,
      balance_notify_threshold: alertThreshold.value,
    })
    showSuccess(next ? `已开启余额预警（低于 $${alertThreshold.value}）` : '已关闭余额不足邮件提醒')
  } catch (err) {
    showError(getErrorMessage(err, '更新余额预警设置失败'))
  } finally {
    togglingAlert.value = false
  }
}

async function handleLogout(): Promise<void> {
  try {
    await showConfirmDialog({
      title: '退出登录',
      message: '确认退出当前账号并返回登录页吗？',
      confirmButtonText: '退出登录',
      cancelButtonText: '取消',
    })
  } catch {
    return
  }

  await authStore.logout()
  keysStore.reset()
  usageStore.reset()
  billingStore.reset()
  showSuccess('已安全退出登录')
  await router.replace('/login')
}

onMounted(() => {
  void authStore.fetchProfile().catch(() => {})
  void keysStore.fetchKeys().catch(() => {})
})
</script>

<template>
  <section class="page-stack reveal">
    <!-- 用户资料头卡 -->
    <div class="hero-surface profile-hero press" @click="openEditProfile">
      <div class="avatar profile-avatar">{{ authStore.avatarInitial }}</div>
      <div class="profile-info">
        <div class="profile-name-row">
          <span class="profile-name">{{ authStore.displayName }}</span>
          <span v-if="authStore.user?.id" class="badge-pill badge-coral">
            UID {{ authStore.user.id }}
          </span>
        </div>
        <div class="profile-email">{{ authStore.user?.email || '—' }}</div>
      </div>
      <span class="edit-hint">编辑 ›</span>
    </div>

    <!-- 外观与暖阳轻快配色 + 深浅切换 -->
    <div class="card theme-card">
      <div class="theme-title">🎨 暖阳轻快主题色</div>
      <div class="accent-grid">
        <button
          type="button"
          class="btn btn-sm press accent-btn"
          :class="{ 'accent-active': themeStore.accent === 'coral' }"
          style="background: var(--ac-coral-soft); color: var(--ac-coral-text)"
          @click="themeStore.setAccent('coral')"
        >
          🍊 暖橙
        </button>
        <button
          type="button"
          class="btn btn-sm press accent-btn"
          :class="{ 'accent-active': themeStore.accent === 'pink' }"
          style="background: var(--ac-pink-soft); color: var(--ac-pink-text)"
          @click="themeStore.setAccent('pink')"
        >
          🌸 樱粉
        </button>
        <button
          type="button"
          class="btn btn-sm press accent-btn"
          :class="{ 'accent-active': themeStore.accent === 'blue' }"
          style="background: var(--ac-blue-soft); color: var(--ac-blue-text)"
          @click="themeStore.setAccent('blue')"
        >
          🌤 晴蓝
        </button>
      </div>

      <div class="seg">
        <button
          type="button"
          class="press"
          :class="{ active: !themeStore.dark }"
          @click="themeStore.setDark(false)"
        >
          ☀️ 暖阳浅色
        </button>
        <button
          type="button"
          class="press"
          :class="{ active: themeStore.dark }"
          @click="themeStore.setDark(true)"
        >
          🌙 暖夜暗色
        </button>
      </div>
    </div>

    <!-- 功能菜单列表（不含推广返利卡片） -->
    <div class="card menu-card">
      <button type="button" class="menu-row press" @click="showConnect = true">
        <span class="tile tile-blue">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round">
            <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
            <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
          </svg>
        </span>
        <div class="menu-main">
          <div class="t">客户端一键接入</div>
          <div class="d">Claude Code / Cursor / Cherry Studio</div>
        </div>
        <span class="chevron">›</span>
      </button>

      <button type="button" class="menu-row press" :disabled="togglingAlert" @click="toggleBalanceAlert">
        <span class="tile tile-amber">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round">
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
          </svg>
        </span>
        <div class="menu-main">
          <div class="t">余额不足邮件预警</div>
          <div class="d">
            {{ alertEnabled ? `已开启 · 低于 $${alertThreshold} 自动提醒` : '已关闭邮件余额提醒' }}
          </div>
        </div>
        <span class="badge-pill" :class="alertEnabled ? 'badge-mint' : 'badge-coral'">
          {{ alertEnabled ? '开启' : '关闭' }}
        </span>
      </button>

      <button type="button" class="menu-row press" @click="showChangePwd = true">
        <span class="tile tile-pink">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
            <rect x="4" y="11" width="16" height="10" rx="2" />
            <path d="M8 11V7a4 4 0 0 1 8 0v4" />
          </svg>
        </span>
        <div class="menu-main">
          <div class="t">修改登录密码</div>
          <div class="d">定期更新密码以保障账户安全</div>
        </div>
        <span class="chevron">›</span>
      </button>
    </div>

    <button type="button" class="btn btn-danger w-full press" @click="handleLogout">
      退出登录
    </button>

    <ConnectHubSheet v-model:show="showConnect" />
    <ChangePasswordSheet v-model:show="showChangePwd" />

    <BottomSheet v-model:show="showEditProfile" title="编辑个人资料">
      <form class="sheet-form" @submit.prevent="saveProfile">
        <div class="field">
          <label for="edit-nickname">显示昵称</label>
          <div class="input-box">
            <input id="edit-nickname" v-model="editUsername" type="text" placeholder="输入新昵称" required />
          </div>
        </div>
        <button type="submit" class="btn btn-primary w-full press" :disabled="savingProfile">
          <span v-if="savingProfile" class="spinner" />
          <span>{{ savingProfile ? '保存中…' : '保存昵称' }}</span>
        </button>
      </form>
    </BottomSheet>
  </section>
</template>

<style scoped>
.profile-hero {
  padding: 16px;
  display: flex;
  align-items: center;
  gap: 14px;
}

.profile-avatar {
  width: 52px;
  height: 52px;
  font-size: 20px;
  flex: none;
}

.profile-info {
  flex: 1;
  min-width: 0;
}

.profile-name-row {
  font-size: 18px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.profile-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.profile-email {
  font-size: 13px;
  color: var(--ac-text-secondary);
  margin-top: 2px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.edit-hint {
  font-size: 12px;
  color: var(--ac-text-tertiary);
  flex: none;
}

.theme-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.theme-title {
  font-size: 14px;
  font-weight: 600;
}

.accent-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}

.accent-btn {
  border: 2px solid transparent;
}

.accent-active {
  border-color: var(--ac-primary);
}

.chevron {
  color: var(--ac-text-tertiary);
  font-size: 18px;
}

.sheet-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
</style>
