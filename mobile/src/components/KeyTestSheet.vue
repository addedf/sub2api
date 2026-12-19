<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import BottomSheet from './BottomSheet.vue'
import { gatewayAPI, type GatewayProtocol } from '@/api/gateway'
import { useKeysStore } from '@/stores/keys'
import { useToast } from '@/composables/useToast'
import { triggerHaptic } from '@/utils/motion'
import type { KeyPingResult } from '@/types/api'

const props = defineProps<{
  show: boolean
  preselectKeyId?: number | null
}>()

const emit = defineEmits<{
  (e: 'update:show', value: boolean): void
}>()

const PRESET_MODELS = [
  { id: 'claude-sonnet-4-20250514', label: 'claude-sonnet-4' },
  { id: 'claude-3-7-sonnet-latest', label: 'claude-3.7-sonnet' },
  { id: 'gpt-5-codex', label: 'gpt-5-codex' },
  { id: 'gpt-4o', label: 'gpt-4o' },
  { id: 'gemini-2.5-pro', label: 'gemini-2.5-pro' },
  { id: 'deepseek-r1', label: 'deepseek-r1' },
]

// Match the Go catalog and default protocol rules in backend/internal/service/opencode_go.go.
const GO_MODELS = {
  openai: ['glm-5.3', 'glm-5.3-flash', 'deepseek-v4-flash', 'deepseek-v4-pro', 'kimi-k3'],
  anthropic: ['minimax-m3', 'minimax-m2.7', 'qwen3.8-max', 'qwen3.8-flash'],
}

const keysStore = useKeysStore()
const { showToast, showWarning } = useToast()

const selectedKeyId = ref<number | ''>('')
const protocol = ref<GatewayProtocol>('openai')
const selectedModels = ref<string[]>(['claude-sonnet-4-20250514'])
const customModel = ref('')
const prompt = ref('Reply PONG only.')
const running = ref(false)
const results = ref<KeyPingResult[]>([])
let activeTest: AbortController | undefined

const activeKey = computed(() =>
  keysStore.items.find((k) => k.id === Number(selectedKeyId.value))
)
const platform = computed(() => {
  const key = activeKey.value
  return key?.group?.platform || keysStore.groups.find((g) => g.id === key?.group_id)?.platform
})
const isOpenCodeGo = computed(() => platform.value === 'opencode_go')
const presetModels = computed(() =>
  isOpenCodeGo.value ? GO_MODELS[protocol.value].map((id) => ({ id, label: id })) : PRESET_MODELS
)

const allPresetSelected = computed(() =>
  presetModels.value.every((m) => selectedModels.value.includes(m.id))
)
const queuedModels = computed(() =>
  [...new Set([...selectedModels.value, customModel.value.trim()].filter(Boolean))]
)

function smartPickModel(): void {
  const item = activeKey.value
  if (!item) return
  customModel.value = ''
  results.value = []
  const hint = `${item.group?.name || ''} ${platform.value || ''} ${item.name}`.toLowerCase()
  if (isOpenCodeGo.value) {
    protocol.value = 'openai'
    selectedModels.value = [GO_MODELS.openai[0]]
  } else if (hint.includes('codex') || hint.includes('openai') || hint.includes('gpt')) {
    selectedModels.value = ['gpt-5-codex']
    protocol.value = 'openai'
  } else if (hint.includes('gemini')) {
    selectedModels.value = ['gemini-2.5-pro']
    protocol.value = 'openai'
  } else if (hint.includes('claude') || hint.includes('anthropic')) {
    selectedModels.value = ['claude-sonnet-4-20250514']
    protocol.value = 'anthropic'
  } else {
    selectedModels.value = ['claude-sonnet-4-20250514']
    protocol.value = 'openai'
  }
}

watch(
  () => props.show,
  (open, _, onCleanup) => {
    if (!open) return
    // Do not send more requests or show stale results after closing the sheet.
    onCleanup(() => activeTest?.abort())
    results.value = []
    if (props.preselectKeyId && keysStore.items.some((k) => k.id === props.preselectKeyId)) {
      selectedKeyId.value = props.preselectKeyId
    } else if (keysStore.items.length) {
      selectedKeyId.value = keysStore.items[0].id
    } else {
      selectedKeyId.value = ''
    }
    smartPickModel()
  }
)

function selectProtocol(next: GatewayProtocol): void {
  if (protocol.value === next) return
  protocol.value = next
  results.value = []
  if (isOpenCodeGo.value) selectedModels.value = [GO_MODELS[next][0]]
}

function toggleModel(modelId: string): void {
  const idx = selectedModels.value.indexOf(modelId)
  if (idx >= 0) {
    selectedModels.value.splice(idx, 1)
  } else {
    selectedModels.value.push(modelId)
  }
}

function toggleSelectAll(): void {
  if (allPresetSelected.value) {
    selectedModels.value = []
  } else {
    selectedModels.value = presetModels.value.map((m) => m.id)
  }
}

async function runTests(): Promise<void> {
  if (running.value) return
  const keyItem = activeKey.value
  if (!keyItem) {
    showWarning('请先选择一把 API 密钥')
    return
  }

  const queue = queuedModels.value
  if (!queue.length) {
    showWarning('请至少选择一个或输入一个要测试的模型')
    return
  }

  running.value = true
  results.value = []
  triggerHaptic(10)

  let passCount = 0
  const promptText = prompt.value.trim() || 'Reply PONG only.'
  const testProtocol = protocol.value
  const testPlatform = platform.value
  const controller = new AbortController()
  activeTest = controller

  try {
    for (const model of queue) {
      const res = await gatewayAPI.testModelConnectivity({
        apiKey: keyItem.key,
        model,
        protocol: testProtocol,
        platform: testPlatform,
        prompt: promptText,
        signal: controller.signal,
      })
      if (controller.signal.aborted) return
      if (res.ok) passCount++
      results.value.push(res)
      keysStore.recordPingResult(keyItem.id, res)
    }
  } finally {
    activeTest = undefined
    running.value = false
  }

  showToast(
    `测试完成：${passCount}/${queue.length} 个模型连通正常`,
    passCount === queue.length ? 'success' : 'warning'
  )
}
</script>

<template>
  <BottomSheet :show="show" title="⚡ 密钥模型连通测试" @update:show="emit('update:show', $event)">
    <div class="field">
      <label for="kt-key-select">当前测试密钥</label>
      <div class="input-box" style="height: 42px">
        <select id="kt-key-select" v-model="selectedKeyId" :disabled="running" @change="smartPickModel">
          <option v-if="!keysStore.items.length" value="">暂无可用密钥</option>
          <option v-for="k in keysStore.items" :key="k.id" :value="k.id">
            {{ k.name }}{{ k.group?.name ? ` · ${k.group.name}` : '' }}{{ k.status !== 'active' ? ' (非活跃)' : '' }}
          </option>
        </select>
      </div>
    </div>

    <div class="field">
      <label>网关协议端点</label>
      <div class="seg">
        <button
          type="button"
          class="press"
          :class="{ active: protocol === 'openai' }"
          :disabled="running"
          @click="selectProtocol('openai')"
        >
          OpenAI (/v1/chat/completions)
        </button>
        <button
          type="button"
          class="press"
          :class="{ active: protocol === 'anthropic' }"
          :disabled="running"
          @click="selectProtocol('anthropic')"
        >
          Anthropic (/v1/messages)
        </button>
      </div>
    </div>

    <div class="field">
      <label>
        <span>选择测试模型（可多选批量测）</span>
        <button type="button" class="section-link press small-link" :disabled="running" @click="toggleSelectAll">
          {{ allPresetSelected ? '取消全选' : '全选常用' }}
        </button>
      </label>
      <div class="model-chips">
        <button
          v-for="m in presetModels"
          :key="m.id"
          type="button"
          class="chip press"
          :class="{ active: selectedModels.includes(m.id) }"
          :disabled="running"
          @click="toggleModel(m.id)"
        >
          {{ m.label }}
        </button>
      </div>
    </div>

    <div class="two-col">
      <div class="field">
        <label for="kt-custom">自定义模型名（选填）</label>
        <div class="input-box compact-input">
          <input
            id="kt-custom"
            v-model="customModel"
            type="text"
            :disabled="running"
            :placeholder="isOpenCodeGo ? '填写模型 ID' : '如 o3-mini'"
            class="mono"
          />
        </div>
      </div>
      <div class="field">
        <label for="kt-prompt">测试指令</label>
        <div class="input-box compact-input">
          <input id="kt-prompt" v-model="prompt" type="text" :disabled="running" />
        </div>
      </div>
    </div>

    <button
      type="button"
      class="btn btn-primary w-full press"
      :disabled="running || !keysStore.items.length"
      @click="runTests"
    >
      <span v-if="running" class="spinner" />
      <span>
        {{
          running
            ? `正在测试连通性 (${results.length}/${queuedModels.length})…`
            : results.length
              ? '⚡ 重新发送测试请求'
              : '⚡ 发送测试请求'
        }}
      </span>
    </button>

    <div v-if="results.length" class="result-list">
      <div
        v-for="(res, idx) in results"
        :key="`${res.model}-${idx}`"
        class="card reveal result-card"
        :class="res.ok ? 'result-ok' : 'result-fail'"
      >
        <div class="result-top">
          <span class="mono result-model">{{ res.model }}</span>
          <span class="badge-pill result-badge" :class="res.ok ? 'badge-mint' : 'badge-danger'">
            {{ res.ok ? `✓ ${res.status} · ${res.ms}ms` : `✗ ${res.status || 'ERR'} · ${res.ms}ms` }}
          </span>
        </div>
        <div class="result-msg">
          <template v-if="res.ok">
            回复：<b>{{ res.reply }}</b>
            <span class="result-tokens">({{ res.tokens }} tok)</span>
          </template>
          <template v-else>
            {{ res.reply }}
          </template>
        </div>
      </div>
    </div>
  </BottomSheet>
</template>

<style scoped>
.small-link {
  min-height: 24px;
  font-size: 12px;
}

.model-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
}

.two-col {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.compact-input {
  height: 42px;
  padding: 0 11px;
}

.result-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.result-card {
  padding: 11px 13px;
}

.result-ok {
  background: var(--ac-success-soft);
  border-color: color-mix(in srgb, var(--ac-success) 35%, var(--ac-border));
}

.result-fail {
  background: var(--ac-danger-soft);
  border-color: color-mix(in srgb, var(--ac-danger) 35%, var(--ac-border));
}

.result-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

.result-model {
  font-size: 13px;
  font-weight: 600;
  color: var(--ac-text);
  word-break: break-all;
}

.result-badge {
  background: var(--ac-surface);
  flex: none;
}

.result-msg {
  font-size: 12px;
  color: var(--ac-text-secondary);
  margin-top: 5px;
  line-height: 1.45;
  word-break: break-word;
}

.result-tokens {
  color: var(--ac-text-tertiary);
  margin-left: 4px;
}
</style>
