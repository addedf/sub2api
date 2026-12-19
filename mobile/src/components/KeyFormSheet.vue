<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import BottomSheet from './BottomSheet.vue'
import { useKeysStore } from '@/stores/keys'
import { useToast } from '@/composables/useToast'
import { getErrorMessage } from '@/utils/error'
import type { ApiKey } from '@/types/api'

const props = defineProps<{
  show: boolean
  editingKey?: ApiKey | null
}>()

const emit = defineEmits<{
  (e: 'update:show', value: boolean): void
  (e: 'saved', key: ApiKey): void
}>()

const keysStore = useKeysStore()
const { showSuccess, showError } = useToast()

const name = ref('')
const groupId = ref<number | ''>('')
const quota = ref('')
const expiresInDays = ref('90')
const submitting = ref(false)

const isEditing = computed(() => Boolean(props.editingKey))
const sheetTitle = computed(() => (isEditing.value ? '编辑 API 密钥' : '新建 API 密钥'))

watch(
  () => props.show,
  async (open) => {
    if (!open) return
    await keysStore.fetchGroups()
    if (props.editingKey) {
      name.value = props.editingKey.name
      groupId.value = props.editingKey.group_id ?? ''
      quota.value = props.editingKey.quota > 0 ? String(props.editingKey.quota) : ''
      expiresInDays.value = ''
    } else {
      name.value = ''
      groupId.value = keysStore.groups[0]?.id ?? ''
      quota.value = ''
      expiresInDays.value = '90'
    }
  }
)

async function handleSubmit(): Promise<void> {
  const cleanName = name.value.trim()
  if (!cleanName) {
    showError('请填写密钥名称')
    return
  }

  submitting.value = true
  try {
    const parsedGroup = groupId.value === '' ? null : Number(groupId.value)
    const parsedQuota = quota.value.trim() ? Number(quota.value) : 0
    const parsedDays = expiresInDays.value.trim() ? Number(expiresInDays.value) : undefined

    let result: ApiKey
    if (props.editingKey) {
      result = await keysStore.updateKey(props.editingKey.id, {
        name: cleanName,
        group_id: parsedGroup,
        quota: Number.isFinite(parsedQuota) && parsedQuota >= 0 ? parsedQuota : 0,
      })
      showSuccess('密钥配置已更新')
    } else {
      result = await keysStore.createKey({
        name: cleanName,
        group_id: parsedGroup,
        quota: Number.isFinite(parsedQuota) && parsedQuota > 0 ? parsedQuota : undefined,
        expires_in_days: parsedDays && parsedDays > 0 ? parsedDays : undefined,
      })
      showSuccess('新密钥已创建并置顶')
    }

    emit('saved', result)
    emit('update:show', false)
  } catch (err) {
    showError(getErrorMessage(err, '保存密钥失败'))
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <BottomSheet :show="show" :title="sheetTitle" @update:show="emit('update:show', $event)">
    <form class="sheet-form" @submit.prevent="handleSubmit">
      <div class="field">
        <label for="kf-name">密钥名称</label>
        <div class="input-box">
          <input
            id="kf-name"
            v-model="name"
            type="text"
            placeholder="如：Cursor 主力开发"
            required
          />
        </div>
      </div>

      <div class="field">
        <label for="kf-group">模型渠道分组</label>
        <div class="input-box">
          <select id="kf-group" v-model="groupId">
            <option value="">默认 / 不指定分组</option>
            <option v-for="g in keysStore.groups" :key="g.id" :value="g.id">
              {{ g.name }} ({{ g.rate_multiplier }}x)
            </option>
          </select>
        </div>
      </div>

      <div class="two-col">
        <div class="field">
          <label for="kf-quota">额度上限 ($)</label>
          <div class="input-box">
            <input
              id="kf-quota"
              v-model="quota"
              type="number"
              min="0"
              step="0.01"
              placeholder="留空为不限"
            />
          </div>
        </div>
        <div v-if="!isEditing" class="field">
          <label for="kf-days">有效天数</label>
          <div class="input-box">
            <input
              id="kf-days"
              v-model="expiresInDays"
              type="number"
              min="1"
              placeholder="留空永不过期"
            />
          </div>
        </div>
      </div>

      <button type="submit" class="btn btn-primary w-full press" :disabled="submitting">
        <span v-if="submitting" class="spinner" />
        <span>{{ submitting ? '保存中…' : isEditing ? '保存修改' : '保存并生成密钥' }}</span>
      </button>
    </form>
  </BottomSheet>
</template>

<style scoped>
.sheet-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.two-col {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}
</style>
