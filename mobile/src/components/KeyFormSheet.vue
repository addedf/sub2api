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
// Number inputs yield a number, or an empty string when cleared.
const quota = ref<number | ''>('')
const expiresInDays = ref<number | ''>(90)
const maxQuota = 999_999_999_999.99 // DECIMAL(20, 8), entered in cents
const maxDays = Math.floor((Date.UTC(10000, 0, 1) - Date.now()) / 86_400_000) // RFC 3339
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
      quota.value = props.editingKey.quota > 0 ? props.editingKey.quota : ''
      expiresInDays.value = ''
    } else {
      name.value = ''
      groupId.value = keysStore.groups[0]?.id ?? ''
      quota.value = ''
      expiresInDays.value = 90
    }
  }
)

async function handleSubmit(): Promise<void> {
  if (submitting.value) return
  const cleanName = name.value.trim()
  if (!cleanName) {
    showError('请填写密钥名称')
    return
  }

  const parsedQuota = quota.value === '' ? 0 : quota.value
  const parsedDays = expiresInDays.value === '' ? undefined : expiresInDays.value
  if (!Number.isFinite(parsedQuota) || parsedQuota < 0 || parsedQuota > maxQuota) {
    showError(`额度上限应在 0 到 ${maxQuota} 之间`)
    return
  }
  if (
    parsedDays !== undefined &&
    (!Number.isInteger(parsedDays) || parsedDays < 1 || parsedDays > maxDays)
  ) {
    showError(`有效天数应为 1 到 ${maxDays} 之间的整数`)
    return
  }

  submitting.value = true
  try {
    const parsedGroup = groupId.value === '' ? null : Number(groupId.value)

    let result: ApiKey
    if (props.editingKey) {
      result = await keysStore.updateKey(props.editingKey.id, {
        name: cleanName,
        // The legacy primary-only update preserves supplemental Web groups.
        group_id: parsedGroup === props.editingKey.group_id ? undefined : parsedGroup,
        quota: parsedQuota,
      })
      showSuccess('密钥配置已更新')
    } else {
      result = await keysStore.createKey({
        name: cleanName,
        group_id: parsedGroup,
        quota: parsedQuota > 0 ? parsedQuota : undefined,
        expires_in_days: parsedDays,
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
            <option v-if="!editingKey?.group_id" value="">默认 / 不指定分组</option>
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
              inputmode="decimal"
              min="0"
              :max="maxQuota"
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
              inputmode="numeric"
              min="1"
              :max="maxDays"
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
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
</style>
