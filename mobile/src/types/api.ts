/**
 * Core Sub2API API & Domain TypeScript Types for Mobile Web App
 */

export interface ApiEnvelope<T = unknown> {
  code: number
  message: string
  data: T
  reason?: string
  metadata?: Record<string, unknown>
}

export interface PaginatedResponse<T> {
  items: T[]
  total: number
  page: number
  page_size: number
  pages: number
}

// ==================== User & Auth ====================

export interface NotifyEmailEntry {
  email: string
  disabled: boolean
  verified: boolean
}

export interface User {
  id: number
  username: string
  email: string
  avatar_url?: string | null
  role: 'admin' | 'user' | 'observer'
  balance: number
  frozen_balance?: number
  concurrency: number
  rpm_limit?: number
  status: 'active' | 'disabled'
  allowed_groups: number[] | null
  balance_notify_enabled: boolean
  balance_notify_threshold: number | null
  balance_notify_extra_emails?: NotifyEmailEntry[]
  last_active_at?: string | null
  created_at: string
  updated_at: string
}

export interface LoginRequest {
  email: string
  password: string
}

export interface TotpLoginResponse {
  requires_2fa: true
  temp_token: string
  user_email_masked?: string
}

export interface TotpLogin2FARequest {
  temp_token: string
  totp_code: string
}

export interface AuthResponse {
  access_token: string
  refresh_token?: string
  expires_in?: number
  token_type: string
  user: User
}

export type LoginResponse = AuthResponse | TotpLoginResponse

export interface RegisterRequest {
  email: string
  password: string
  username?: string
  verify_code?: string
}

export interface SendVerifyCodeRequest {
  email: string
}

export interface SendVerifyCodeResponse {
  message: string
  countdown: number
}

export interface ForgotPasswordRequest {
  email: string
}

export interface ForgotPasswordResponse {
  message: string
}

export interface PublicSettings {
  site_name?: string
  site_logo?: string
  site_subtitle?: string
  api_base_url?: string
  registration_enabled?: boolean
  email_verify_enabled?: boolean
  password_reset_enabled?: boolean
  payment_enabled?: boolean
  payment_balance_disabled?: boolean
  google_oauth_enabled?: boolean
  wechat_oauth_enabled?: boolean
  wechat_oauth_open_enabled?: boolean
  wechat_oauth_mp_enabled?: boolean
  wechat_oauth_mobile_enabled?: boolean
  balance_low_notify_enabled?: boolean
  balance_low_notify_threshold?: number
}

export type OAuthTokens = Omit<AuthResponse, 'user'>

export interface GoogleRegistration {
  provider: string
  redirect: string
  error: string
  invitation_required?: boolean
  resolved_email?: string
  email?: string
}

export interface OAuthLoginStartResponse {
  authorize_url: string
}

// ==================== Groups & API Keys ====================

export interface Group {
  id: number
  name: string
  description: string | null
  platform: string
  rate_multiplier: number
  is_exclusive: boolean
  status: 'active' | 'inactive'
  subscription_type?: string
}

export type KeyVisualStatus = 'ok' | 'warn' | 'dead'

export interface ApiKey {
  id: number
  user_id: number
  key: string
  name: string
  group_id: number | null
  status: 'active' | 'inactive' | 'quota_exhausted' | 'expired'
  ip_whitelist?: string[]
  ip_blacklist?: string[]
  last_used_at: string | null
  last_used_ip?: string | null
  quota: number
  quota_used: number
  expires_at: string | null
  created_at: string
  updated_at: string
  current_concurrency?: number
  concurrency_limit?: number
  group?: Group
}

export interface CreateApiKeyRequest {
  name: string
  group_id?: number | null
  quota?: number
  expires_in_days?: number
  concurrency_limit?: number
}

export interface UpdateApiKeyRequest {
  name?: string
  group_id?: number | null
  status?: 'active' | 'inactive'
  quota?: number
  expires_at?: string | null
  concurrency_limit?: number
}

export interface KeyPingResult {
  ok: boolean
  status: number
  ms: number
  model: string
  tokens?: number | string
  reply: string
  testedAt: number
}

// ==================== Usage & Dashboard ====================

export interface UserDashboardStats {
  yesterday_site_rank?: { day: string; rank: number }
  total_api_keys: number
  active_api_keys: number
  total_requests: number
  total_input_tokens: number
  total_output_tokens: number
  total_cache_creation_tokens: number
  total_cache_read_tokens: number
  total_tokens: number
  total_cost: number
  total_actual_cost: number
  today_requests: number
  today_input_tokens: number
  today_output_tokens: number
  today_cache_creation_tokens: number
  today_cache_read_tokens: number
  today_tokens: number
  today_cost: number
  today_actual_cost: number
  average_duration_ms: number
  rpm: number
  tpm: number
}

export interface TrendDataPoint {
  date: string
  requests: number
  input_tokens: number
  output_tokens: number
  cache_creation_tokens: number
  cache_read_tokens: number
  total_tokens: number
  cost: number
  actual_cost: number
}

export interface TrendResponse {
  trend: TrendDataPoint[]
  start_date: string
  end_date: string
  granularity: string
}

export interface ModelStat {
  model: string
  requests: number
  input_tokens: number
  output_tokens: number
  cache_creation_tokens: number
  cache_read_tokens: number
  total_tokens: number
  cost: number
  actual_cost: number
}

export interface GroupStat {
  group_id: number
  group_name: string
  requests: number
  total_tokens: number
  cost: number
  actual_cost: number
}

export interface UsageDashboardSnapshotV2Response {
  generated_at: string
  start_date: string
  end_date: string
  granularity: string
  trend?: TrendDataPoint[]
  models?: ModelStat[]
  groups?: GroupStat[]
}

export interface UsageLog {
  id: number
  user_id: number
  api_key_id: number
  request_id: string
  model: string
  group_id: number | null
  input_tokens: number
  output_tokens: number
  cache_creation_tokens: number
  cache_read_tokens: number
  total_cost: number
  actual_cost: number
  rate_multiplier: number
  duration_ms: number | null
  first_token_ms: number | null
  stream: boolean
  created_at: string
  api_key?: Pick<ApiKey, 'id' | 'name'>
  group?: Pick<Group, 'id' | 'name'>
}

export interface BatchApiKeyUsageStats {
  api_key_id: number
  today_actual_cost: number
  total_actual_cost: number
}

export interface BatchApiKeysUsageResponse {
  stats: Record<string, BatchApiKeyUsageStats>
}

// ==================== Announcements ====================

export interface UserAnnouncement {
  id: number
  title: string
  content: string
  notify_mode?: string
  starts_at?: string
  ends_at?: string
  read_at?: string
  created_at: string
  updated_at: string
}

// ==================== Redeem & Payment ====================

export interface RedeemResult {
  message: string
  type: string
  value: number
  new_balance?: number
  new_concurrency?: number
}

export interface RedeemHistoryItem {
  id: number
  code: string
  type: string
  value: number
  status: string
  used_at: string
  created_at: string
  notes?: string
}

export interface RechargeBonusTier {
  min_amount: number
  bonus_percent: number
}

export interface MethodLimit {
  payment_type: string
  currency?: string
  display_name?: string
  daily_limit: number
  daily_used?: number
  daily_remaining?: number
  single_min: number
  single_max: number
  fee_rate: number
  available?: boolean
}

export interface CheckoutInfoResponse {
  methods: Record<string, MethodLimit>
  global_min: number
  global_max: number
  balance_disabled: boolean
  balance_recharge_multiplier: number
  subscription_usd_to_cny_rate: number
  recharge_fee_rate: number
  recharge_bonus_tiers?: RechargeBonusTier[]
  recharge_bonus_mode?: string
  recharge_bonus_notice?: string
  help_text?: string
}

export interface CreateOrderRequest {
  amount: number
  payment_type: string
  order_type: 'balance' | 'subscription'
  return_url?: string
  is_mobile?: boolean
}

export interface CreateOrderResult {
  order_id: number
  amount: number
  pay_url?: string
  qr_code?: string
  currency?: string
  pay_amount: number
  fee_rate: number
  bonus_amount?: number
  expires_at: string
  out_trade_no?: string
  payment_type?: string
}

export interface PaymentOrder {
  id: number
  user_id: number
  amount: number
  pay_amount: number
  currency?: string
  fee_rate: number
  bonus_amount?: number
  payment_type: string
  out_trade_no: string
  status: string
  order_type: string
  created_at: string
  expires_at: string
  paid_at?: string
  completed_at?: string
}
