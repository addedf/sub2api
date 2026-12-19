<script setup lang="ts">
import { computed, ref } from 'vue'
import BottomSheet from './BottomSheet.vue'
import { useAuthStore } from '@/stores/auth'
import { useKeysStore } from '@/stores/keys'
import { useToast } from '@/composables/useToast'
import { triggerHaptic } from '@/utils/motion'

defineProps<{
  show: boolean
}>()

const emit = defineEmits<{
  (e: 'update:show', value: boolean): void
}>()

const authStore = useAuthStore()
const keysStore = useKeysStore()
const { showInfo } = useToast()

const clientType = ref<'claude' | 'openai'>('claude')

const baseUrl = computed(() => {
  const configured = authStore.publicSettings?.api_base_url?.trim()
  if (configured) return configured.replace(/\/+$/, '')
  return window.location.origin
})

const firstActiveKey = computed(() => {
  const active = keysStore.items.find((k) => k.status === 'active') || keysStore.items[0]
  return active?.key || 'sk-your-sub2api-key'
})

const envSnippet = computed(() => {
  if (clientType.value === 'claude') {
    return `export ANTHROPIC_BASE_URL="${baseUrl.value}"\nexport ANTHROPIC_AUTH_TOKEN="${firstActiveKey.value}"`
  }
  return `export OPENAI_BASE_URL="${baseUrl.value}/v1"\nexport OPENAI_API_KEY="${firstActiveKey.value}"`
})

async function copyConfig(): Promise<void> {
  try {
    await navigator.clipboard.writeText(envSnippet.value)
  } catch {
    // fallback ignored
  }
  triggerHaptic(10)
  emit('update:show', false)
  showInfo('接入配置已复制，可直接粘贴到终端或客户端')
}
</script>

<template>
  <BottomSheet :show="show" title="客户端一键接入" @update:show="emit('update:show', $event)">
    <div class="seg">
      <button
        type="button"
        class="press"
        :class="{ active: clientType === 'claude' }"
        @click="clientType = 'claude'"
      >
        Claude Code (Anthropic)
      </button>
      <button
        type="button"
        class="press"
        :class="{ active: clientType === 'openai' }"
        @click="clientType = 'openai'"
      >
        Cursor / Cherry (OpenAI)
      </button>
    </div>

    <p class="desc">复制下方环境变量或接口配置，自动填入当前活跃密钥：</p>

    <pre class="snippet mono">{{ envSnippet }}</pre>

    <button type="button" class="btn btn-soft-blue w-full press" @click="copyConfig">
      一键复制接入配置
    </button>
  </BottomSheet>
</template>

<style scoped>
.desc {
  font-size: 12px;
  color: var(--ac-text-secondary);
  line-height: 1.5;
}

.snippet {
  background: var(--ac-bg-sunken);
  border: 1px solid var(--ac-border);
  border-radius: 14px;
  padding: 12px 14px;
  font-size: 12px;
  line-height: 1.6;
  color: var(--ac-text);
  white-space: pre-wrap;
  word-break: break-all;
}
</style>
