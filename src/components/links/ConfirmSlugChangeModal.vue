<script setup lang="ts">
import { toRef } from 'vue'
import LoadingButton from '@/components/LoadingButton.vue'
import { useDelayedFlag } from '@/composables/useDelayedFlag'
import { stripProtocol } from '@/utils/format'

const visible = defineModel<boolean>('visible', { required: true })
const props = defineProps<{ oldShortUrl: string; newShortUrl: string; pending: boolean }>()
const emit = defineEmits<{ confirm: [] }>()

// The lock is immediate; only the look of it waits.
const showPending = useDelayedFlag(toRef(props, 'pending'))

function close() {
  if (!props.pending) visible.value = false
}
</script>

<template>
  <UModal
    :open="visible"
    title="Đổi slug?"
    :dismissible="!pending"
    :close="{ disabled: showPending }"
    :ui="{ footer: 'bg-muted' }"
    @update:open="(open) => !open && close()"
  >
    <template #body>
      <div class="flex flex-col gap-4">
        <div class="rounded-lg border border-default px-4 py-3 text-sm">
          <div class="wrap-anywhere text-muted line-through">{{ stripProtocol(oldShortUrl) }}</div>
          <div class="flex items-start gap-1">
            <UIcon name="i-lucide-corner-down-right" class="mt-0.5 size-4 shrink-0 text-muted" />
            <span class="font-semibold wrap-anywhere text-highlighted">{{ stripProtocol(newShortUrl) }}</span>
          </div>
        </div>
        <p class="text-sm wrap-anywhere">
          Link cũ sẽ ngừng hoạt động ngay, và người khác có thể dùng lại slug cũ. Hãy cập nhật link ở những nơi bạn đã chia sẻ.
        </p>
      </div>
    </template>

    <template #footer>
      <div class="flex w-full justify-end gap-3">
        <UButton size="lg" color="neutral" variant="outline" class="min-w-20 justify-center py-1.75" :disabled="showPending" @click="close">Quay lại</UButton>
        <LoadingButton size="lg" class="min-w-20 justify-center py-1.75" :loading="showPending" @click="emit('confirm')">Lưu</LoadingButton>
      </div>
    </template>
  </UModal>
</template>
