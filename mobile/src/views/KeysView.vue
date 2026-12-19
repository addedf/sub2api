<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { showConfirmDialog } from 'vant'
import { useKeysStore } from '@/stores/keys'
import { useToast } from '@/composables/useToast'
import { getErrorMessage } from '@/utils/error'
import {
  deriveKeyVisualStatus,
  formatKeyExpiry,
  formatMoney,
  groupBadgeTone,
  maskApiKey,
} from '@/utils/format'
import { triggerHaptic } from '@/utils/motion'
import type { ApiKey, KeyVisualStatus } from '@/types/api'
import StatusLamp from '@/components/StatusLamp.vue'
import SkeletonBlock from '@/components/SkeletonBlock.vue'
import KeyFormSheet from '@/components/KeyFormSheet.vue'
import KeyTestSheet from '@/components/KeyTestSheet.vue'

const keysStore = useKeysStore()
const { showSuccess, showWarning, showError } = useToast()

const refreshing = ref(false)
const showFormSheet = ref(false)
const editingKey = ref<ApiKey | null>(null)
const showTestSheet = ref(false)
const testPreselectId = ref<number | null>(null)
const copiedKeyId = ref<number | null>(null)

/* Swipe-left state (B3: 248px action rail, smooth snap) */
const ACTIONS_WIDTH = 248
const SNAP_THRESHOLD = 56
const openKeyId = ref<number | null>(null)
const draggingKeyId = ref<number | null>(null)
const dragOffset = ref(0)

let startX = 0
let baseOffset = 0
let didMove = false

function cardStyle(id: number): Record<string, string> {
  if (draggingKeyId.value === id) {
    return { transform: `translateX(${dragOffset.value}px)` }
  }
  if (openKeyId.value === id) {
    return { transform: `translateX(-${ACTIONS_WIDTH}px)` }
  }
  return {}
}

function onPointerDown(e: PointerEvent, id: number): void {
  const target = e.target as HTMLElement | null
  if (target?.closest('.copy-btn') || target?.closest('.test-btn')) return
  draggingKeyId.value = id
  didMove = false
  startX = e.clientX
  baseOffset = openKeyId.value === id ? -ACTIONS_WIDTH : 0
  dragOffset.value = baseOffset
  ;(e.currentTarget as HTMLElement)?.setPointerCapture?.(e.pointerId)
}

function onPointerMove(e: PointerEvent, id: number): void {
  if (draggingKeyId.value !== id) return
  const dx = e.clientX - startX
  if (Math.abs(dx) > 6) didMove = true
  dragOffset.value = Math.max(-ACTIONS_WIDTH - 18, Math.min(8, baseOffset + dx))
}

function onPointerEnd(e: PointerEvent, id: number): void {
  if (draggingKeyId.value !== id) return
  const dx = baseOffset + (e.clientX - startX)
  draggingKeyId.value = null
  if (didMove) {
    openKeyId.value = dx < -SNAP_THRESHOLD ? id : null
  } else if (openKeyId.value === id) {
    openKeyId.value = null
  }
}

function playSwipeDemo(): void {
  const first = keysStore.filteredItems[0]
  if (!first) return
  openKeyId.value = first.id
  window.setTimeout(() => {
    if (openKeyId.value === first.id) openKeyId.value = null
  }, 1300)
}

function openCreate(): void {
  editingKey.value = null
  showFormSheet.value = true
}

function openEdit(item: ApiKey): void {
  openKeyId.value = null
  editingKey.value = item
  showFormSheet.value = true
}

function openTest(keyId?: number): void {
  openKeyId.value = null
  testPreselectId.value = keyId ?? null
  showTestSheet.value = true
}

async function copyKey(item: ApiKey): Promise<void> {
  if (deriveKeyVisualStatus(item) === 'dead') return
  try {
    await navigator.clipboard.writeText(item.key)
  } catch {
    // ignore clipboard fallback
  }
  triggerHaptic(10)
  copiedKeyId.value = item.id
  showSuccess('密钥已复制到剪贴板')
  window.setTimeout(() => {
    if (copiedKeyId.value === item.id) copiedKeyId.value = null
  }, 1500)
}

async function handleToggleStatus(item: ApiKey): Promise<void> {
  openKeyId.value = null
  try {
    const updated = await keysStore.toggleKeyStatus(item)
    showWarning(updated.status === 'active' ? '密钥已重新启用' : '密钥已停用')
  } catch (err) {
    showError(getErrorMessage(err, '更新密钥状态失败'))
  }
}

async function handleDelete(item: ApiKey): Promise<void> {
  openKeyId.value = null
  try {
    await showConfirmDialog({
      title: '删除 API 密钥',
      message: `确认删除「${item.name}」吗？删除后绑定该密钥的客户端将立即失效。`,
      confirmButtonText: '确认删除',
      cancelButtonText: '取消',
    })
  } catch {
    return
  }

  try {
    await keysStore.deleteKey(item.id)
    showError('密钥已删除')
  } catch (err) {
    showError(getErrorMessage(err, '删除密钥失败'))
  }
}

async function onPullRefresh(): Promise<void> {
  refreshing.value = true
  try {
    await keysStore.fetchKeys(true)
    showSuccess('密钥列表已更新')
  } catch (err) {
    showError(getErrorMessage(err, '加载密钥失败'))
  } finally {
    refreshing.value = false
  }
}

function statusMeta(st: KeyVisualStatus): { label: string; color: string } {
  if (st === 'ok') return { label: '正常', color: 'var(--ac-success-text)' }
  if (st === 'warn') return { label: '即将到期', color: 'var(--ac-warning-text)' }
  return { label: '已停用', color: 'var(--ac-text-tertiary)' }
}

onMounted(() => {
  void keysStore.fetchKeys(true).catch((err) => {
    showError(getErrorMessage(err, '加载密钥失败'))
  })
})
</script>

<template>
  <van-pull-refresh v-model="refreshing" @refresh="onPullRefresh">
    <section class="page-stack reveal">
      <div class="keys-toolbar">
        <label class="input-box search-box">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round">
            <circle cx="11" cy="11" r="7" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            v-model="keysStore.search"
            type="search"
            placeholder="搜索名称 / sk-..."
          />
        </label>
        <button type="button" class="btn btn-soft-blue press toolbar-btn" @click="openTest()">
          ⚡ 测连通
        </button>
        <button type="button" class="btn btn-primary press toolbar-btn" @click="openCreate">
          + 新建
        </button>
      </div>

      <div class="chips">
        <button
          type="button"
          class="chip press"
          :class="{ active: keysStore.filter === 'all' }"
          @click="keysStore.filter = 'all'"
        >
          全部 <span>{{ keysStore.statusCounts.all }}</span>
        </button>
        <button
          type="button"
          class="chip press"
          :class="{ active: keysStore.filter === 'ok' }"
          @click="keysStore.filter = 'ok'"
        >
          <StatusLamp status="ok" static-dot />
          正常 <span>{{ keysStore.statusCounts.ok }}</span>
        </button>
        <button
          type="button"
          class="chip press"
          :class="{ active: keysStore.filter === 'warn' }"
          @click="keysStore.filter = 'warn'"
        >
          <StatusLamp status="warn" static-dot />
          即将到期 <span>{{ keysStore.statusCounts.warn }}</span>
        </button>
        <button
          type="button"
          class="chip press"
          :class="{ active: keysStore.filter === 'dead' }"
          @click="keysStore.filter = 'dead'"
        >
          <StatusLamp status="dead" static-dot />
          已停用 <span>{{ keysStore.statusCounts.dead }}</span>
        </button>
      </div>

      <div class="swipe-hint">
        <span>⚡ 点「测试」验证模型连通；左滑编辑 / 删除</span>
        <button
          v-if="keysStore.filteredItems.length"
          type="button"
          class="section-link press demo-btn"
          @click="playSwipeDemo"
        >
          ▶ 滑动演示
        </button>
      </div>

      <!-- Isomorphic Skeleton Loader -->
      <div v-if="keysStore.loading && !keysStore.loaded" class="key-list">
        <div v-for="i in 4" :key="i" class="card key-skeleton">
          <div class="key-skeleton-left">
            <SkeletonBlock width="62%" height="16px" />
            <SkeletonBlock width="48%" height="13px" />
            <SkeletonBlock width="70%" height="12px" />
          </div>
          <SkeletonBlock width="84px" height="36px" radius="13px" />
        </div>
      </div>

      <div v-else-if="!keysStore.filteredItems.length" class="card empty-card">
        暂无匹配的密钥，点击右上角「+ 新建」创建一把吧 ✨
      </div>

      <div v-else class="key-list">
        <div
          v-for="item in keysStore.filteredItems"
          :key="item.id"
          class="row-wrap"
        >
          <div class="row-actions">
            <button type="button" class="act act-test" @click="openTest(item.id)">
              <span>测连通</span>
            </button>
            <button type="button" class="act act-edit" @click="openEdit(item)">
              <span>编辑</span>
            </button>
            <button type="button" class="act act-pause" @click="handleToggleStatus(item)">
              <span>{{ item.status === 'active' ? '停用' : '启用' }}</span>
            </button>
            <button type="button" class="act act-del" @click="handleDelete(item)">
              <span>删除</span>
            </button>
          </div>

          <div
            class="row-card"
            :class="{ dragging: draggingKeyId === item.id, inactive: deriveKeyVisualStatus(item) === 'dead' }"
            :style="cardStyle(item.id)"
            @pointerdown="onPointerDown($event, item.id)"
            @pointermove="onPointerMove($event, item.id)"
            @pointerup="onPointerEnd($event, item.id)"
            @pointercancel="onPointerEnd($event, item.id)"
          >
            <div class="key-info">
              <div class="key-title-row">
                <span class="key-name">{{ item.name }}</span>
                <span
                  v-if="item.group?.name"
                  class="badge-pill"
                  :class="`badge-${groupBadgeTone(item.group.name, item.group.platform)}`"
                >
                  {{ item.group.name }}
                </span>
                <span
                  class="status-tag"
                  :style="{ color: statusMeta(deriveKeyVisualStatus(item)).color }"
                >
                  <StatusLamp :status="deriveKeyVisualStatus(item)" />
                  {{ statusMeta(deriveKeyVisualStatus(item)).label }}
                </span>
                <span
                  v-if="keysStore.pingMap[item.id]"
                  class="badge-pill ping-badge"
                  :class="keysStore.pingMap[item.id].ok ? 'badge-mint' : 'badge-amber'"
                >
                  {{ keysStore.pingMap[item.id].ok ? `✓ ${keysStore.pingMap[item.id].ms}ms` : '✗ 受限' }}
                </span>
              </div>

              <div class="mono key-masked">{{ maskApiKey(item.key) }}</div>

              <div class="key-meta">
                <span>
                  今日
                  <b>${{ formatMoney(keysStore.usageMap[String(item.id)]?.today_actual_cost ?? 0) }}</b>
                </span>
                <span>
                  额度
                  <b>{{ item.quota > 0 ? `$${formatMoney(item.quota)}` : '不限额' }}</b>
                </span>
                <span>{{ formatKeyExpiry(item) }}</span>
              </div>
            </div>

            <div class="key-btns">
              <button
                type="button"
                class="test-btn press"
                aria-label="测试模型连通"
                @click.stop="openTest(item.id)"
              >
                ⚡ 测试
              </button>
              <button
                type="button"
                class="copy-btn press"
                :class="{ copied: copiedKeyId === item.id }"
                :disabled="deriveKeyVisualStatus(item) === 'dead'"
                aria-label="复制密钥"
                @click.stop="copyKey(item)"
              >
                <svg v-if="copiedKeyId === item.id" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="m4 12.5 5 5L20 6.5" />
                </svg>
                <svg v-else width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
                  <rect x="9" y="9" width="12" height="12" rx="2" />
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>

    <KeyFormSheet v-model:show="showFormSheet" :editing-key="editingKey" />
    <KeyTestSheet v-model:show="showTestSheet" :preselect-key-id="testPreselectId" />
  </van-pull-refresh>
</template>

<style scoped>
.keys-toolbar {
  display: flex;
  gap: 8px;
}

.search-box {
  min-width: 0;
  flex: 1;
  height: 44px;
  padding: 0 12px;
}

.toolbar-btn {
  padding: 0 12px;
  font-size: 13px;
  flex: none;
}

.chips .chip {
  gap: 4px;
  padding: 0 9px;
}

.swipe-hint {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  color: var(--ac-text-tertiary);
}

.demo-btn {
  font-size: 12px;
  min-height: 28px;
}

.key-list {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.key-skeleton {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.key-skeleton-left {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.empty-card {
  text-align: center;
  padding: 28px 16px;
  color: var(--ac-text-tertiary);
  font-size: 13px;
}

.row-wrap {
  position: relative;
  border-radius: 20px;
  overflow: hidden;
}

.row-actions {
  position: absolute;
  inset: 0 0 0 auto;
  display: flex;
  align-items: stretch;
}

.act {
  width: 62px;
  border: none;
  color: #ffffff;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
}

.act-test {
  background: var(--ac-success);
}
.act-edit {
  background: var(--ac-coral);
}
.act-pause {
  background: var(--ac-warning);
}
.act-del {
  background: var(--ac-danger);
}

.row-card {
  position: relative;
  min-height: 76px;
  padding: 13px 12px 13px 15px;
  background: var(--ac-surface);
  border: 1px solid var(--ac-border);
  border-radius: 20px;
  box-shadow: var(--ac-shadow-card);
  display: flex;
  align-items: center;
  gap: 10px;
  transition: transform var(--ac-dur-base) var(--ac-ease-out);
  touch-action: pan-y;
  user-select: none;
  -webkit-user-select: none;
}

/* Keep the card opaque so closed swipe actions do not show through. */
.row-card.inactive > * {
  opacity: 0.72;
}

.row-card.dragging {
  transition: none;
}

.key-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.key-title-row {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.key-name {
  font-size: 15px;
  font-weight: 600;
  color: var(--ac-text);
}

.status-tag {
  font-size: 11px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.ping-badge {
  height: 19px;
  font-size: 10px;
}

.key-masked {
  font-size: 12px;
  color: var(--ac-text-tertiary);
}

.key-meta {
  font-size: 11px;
  color: var(--ac-text-tertiary);
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.key-meta b {
  color: var(--ac-text-secondary);
}

.key-btns {
  display: flex;
  align-items: center;
  gap: 6px;
  flex: none;
}

.test-btn {
  flex: none;
  height: 38px;
  padding: 0 10px;
  border-radius: 13px;
  border: none;
  background: var(--ac-coral-soft);
  color: var(--ac-coral-text);
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  font-weight: 600;
}

.copy-btn {
  flex: none;
  width: 38px;
  height: 38px;
  border-radius: 13px;
  border: none;
  background: var(--ac-blue-soft);
  color: var(--ac-blue-text);
  display: grid;
  place-items: center;
}

.copy-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.copy-btn.copied {
  background: var(--ac-success-soft);
  color: var(--ac-success-text);
  animation: acHapticPulse 0.3s var(--ac-ease-out);
}

@keyframes acHapticPulse {
  50% {
    transform: scale(0.9);
  }
}

@media (prefers-reduced-motion: reduce) {
  .copy-btn.copied {
    animation-duration: 1ms;
  }
}
</style>
