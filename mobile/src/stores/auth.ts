import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { authAPI, userAPI } from '@/api'
import type {
  LoginRequest,
  LoginResponse,
  OAuthTokens,
  PublicSettings,
  RegisterRequest,
  TotpLogin2FARequest,
  User,
} from '@/types/api'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(authAPI.getStoredUser())
  const token = ref<string | null>(authAPI.getStoredToken())
  const publicSettings = ref<PublicSettings | null>(null)
  const loadingProfile = ref(false)

  const isAuthenticated = computed(() => Boolean(token.value))
  const displayName = computed(() => {
    const u = user.value
    if (!u) return '开发者'
    return (u.username || u.email?.split('@')[0] || '开发者').trim()
  })
  const avatarInitial = computed(() => displayName.value.charAt(0).toUpperCase() || 'S')
  const balance = computed(() => Number(user.value?.balance ?? 0))

  function setUser(next: User | null): void {
    user.value = next
    if (next) {
      localStorage.setItem('auth_user', JSON.stringify(next))
    } else {
      localStorage.removeItem('auth_user')
    }
  }

  function updateLocalBalance(newBalance: number): void {
    if (user.value) {
      setUser({ ...user.value, balance: Number(newBalance) })
    }
  }

  async function loadPublicSettings(force = false): Promise<PublicSettings | null> {
    if (publicSettings.value && !force) return publicSettings.value
    try {
      publicSettings.value = await authAPI.getPublicSettings()
      return publicSettings.value
    } catch {
      return null
    }
  }

  async function login(payload: LoginRequest): Promise<LoginResponse> {
    const res = await authAPI.login(payload)
    if (!authAPI.isTotp2FARequired(res)) {
      token.value = res.access_token
      setUser(res.user)
    }
    return res
  }

  async function login2FA(payload: TotpLogin2FARequest): Promise<User> {
    const res = await authAPI.login2FA(payload)
    token.value = res.access_token
    setUser(res.user)
    return res.user
  }

  async function register(payload: RegisterRequest): Promise<User> {
    const res = await authAPI.register(payload)
    token.value = res.access_token
    setUser(res.user)
    if (payload.username && payload.username.trim() && res.user.username !== payload.username.trim()) {
      try {
        const updated = await userAPI.updateProfile({ username: payload.username.trim() })
        setUser(updated)
        return updated
      } catch {
        // Non-blocking: registration already succeeded
      }
    }
    return res.user
  }

  async function loginWithGoogle(tokens: OAuthTokens): Promise<void> {
    const profile = await authAPI.verifyOAuthSession(tokens)
    token.value = tokens.access_token
    setUser(profile)
  }

  async function fetchProfile(): Promise<User | null> {
    if (!token.value) return null
    loadingProfile.value = true
    try {
      const profile = await userAPI.getProfile()
      setUser(profile)
      return profile
    } finally {
      loadingProfile.value = false
    }
  }

  async function updateProfile(payload: {
    username?: string
    balance_notify_enabled?: boolean
    balance_notify_threshold?: number | null
  }): Promise<User> {
    const updated = await userAPI.updateProfile(payload)
    setUser(updated)
    return updated
  }

  async function changePassword(oldPassword: string, newPassword: string): Promise<void> {
    await userAPI.changePassword(oldPassword, newPassword)
  }

  async function logout(): Promise<void> {
    await authAPI.logout()
    token.value = null
    setUser(null)
  }

  return {
    user,
    token,
    publicSettings,
    loadingProfile,
    isAuthenticated,
    displayName,
    avatarInitial,
    balance,
    setUser,
    updateLocalBalance,
    loadPublicSettings,
    login,
    login2FA,
    loginWithGoogle,
    register,
    fetchProfile,
    updateProfile,
    changePassword,
    logout,
  }
})
