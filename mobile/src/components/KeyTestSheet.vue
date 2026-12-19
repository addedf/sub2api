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

const keysStore = useKeysStore()
const { showToast, showWarning } = useToast()

const selectedKeyId = ref<number | ''>('')
const protocol = ref<GatewayProtocol>('openai')
const selectedModels = ref<string[]>(['claude-sonnet-4-20250514'])
const customModel = ref('')
const prompt = ref('Reply PONG only.')
const running = ref(false)
const results = ref<KeyPingResult[]>([])

const activeKey = computed(() =>
  keysStore.items.find((k) => k.id === Number(selectedKeyId.value))
)

const allPresetSelected = computed(() =>
  PRESET_MODELS.every((m) => selectedModels.value.includes(m.id))
)

function smartPickModel(keyId: number): void {
  const item = keysStore.items.find((k) => k.id === keyId)
  if (!item) return
  const hint = `${item.group?.name || ''} ${item.group?.platform || ''} ${item.name}`.toLowerCase()
  if (hint.includes('codex') || hint.includes('openai') || hint.includes('gpt')) {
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
  }
}

watch(
  () => props.show,
  (open) => {
    if (!open) return
    results.value = []
    if (props.preselectKeyId && keysStore.items.some((k) => k.id === props.preselectKeyId)) {
      selectedKeyId.value = props.preselectKeyId
    } else if (keysStore.items.length) {
      selectedKeyId.value = keysStore.items[0].id
    } else {
      selectedKeyId.value = ''
    }
    if (selectedKeyId.value !== '') {
      smartPickModel(Number(selectedKeyId.value))
    }
  }
)

function onKeyChange(): void {
  if (selectedKeyId.value !== '') {
    smartPickModel(Number(selectedKeyId.value))
  }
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
    selectedModels.value = PRESET_MODELS.map((m) => m.id)
  }
}

async function runTests(): Promise<void> {
  const keyItem = activeKey.value
  if (!keyItem) {
    showWarning('请先选择一把 API 密钥')
    return
  }

  const queue = [...selectedModels.value]
  const custom = customModel.value.trim()
  if (custom && !queue.includes(custom)) {
    queue.push(custom)
  }
  if (!queue.length) {
    showWarning('请至少选择一个或输入一个要测试的模型')
    return
  }

  running.value = true
  results.value = []
  triggerHaptic(10)

  let passCount = 0
  const promptText = prompt.value.trim() || 'Reply PONG only.'

  for (const model of queue) {
    const res = await gatewayAPI.testModelConnectivity({
      apiKey: keyItem.key,
      model,
      protocol: protocol.value,
      prompt: promptText,
    })
    if (res.ok) passCount++
    results.value.push(res)
    keysStore.recordPingResult(keyItem.id, res)
  }

  running.value = false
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
        <select id="kt-key-select" v-model="selectedKeyId" @change="onKeyChange">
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
          @click="protocol = 'openai'"
        >
          OpenAI (/v1/chat/completions)
        </button>
        <button
          type="button"
          class="press"
          :class="{ active: protocol === 'anthropic' }"
          @click="protocol = 'anthropic'"
        >
          Anthropic (/v1/messages)
        </button>
      </div>
    </div>

    <div class="field">
      <label>
        <span>选择测试模型（可多选批量测）</span>
        <button type="button" class="section-link press small-link" @click="toggleSelectAll">
          {{ allPresetSelected ? '取消全选' : '全选常用' }}
        </button>
      </label>
      <div class="model-chips">
        <button
          v-for="m in PRESET_MODELS"
          :key="m.id"
          type="button"
          class="chip press"
          :class="{ active: selectedModels.includes(m.id) }"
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
            placeholder="如 o3-mini"
            class="mono"
          />
        </div>
      </div>
      <div class="field">
        <label for="kt-prompt">测试指令</label>
        <div class="input-box compact-input">
          <input id="kt-prompt" v-model="prompt" type="text" />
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
            ? `正在测试连通性 (${results.length}/${selectedModels.length + (customModel.trim() ? 1 : 0)})…`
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
  grid-template-columns: 1fr 1fr;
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
