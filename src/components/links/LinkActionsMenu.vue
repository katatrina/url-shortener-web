<script setup lang="ts">
defineProps<{ label: string }>()
const emit = defineEmits<{ edit: []; delete: [] }>()

// Emit after the menu has closed and focus is back on its button, so closing the dialog returns focus there.
let afterClose: (() => void) | null = null

function onClosed() {
  if (!afterClose) return
  setTimeout(afterClose, 20)
  afterClose = null
}
</script>

<template>
  <!-- Large items in separate groups, so it's hard to hit the wrong one. -->
  <UDropdownMenu
    size="lg"
    :items="[
      [{ label: 'Sửa', icon: 'i-lucide-pencil', onSelect: () => { afterClose = () => emit('edit') } }],
      [{ label: 'Xóa', icon: 'i-lucide-trash-2', color: 'error', onSelect: () => { afterClose = () => emit('delete') } }],
    ]"
    :content="{ align: 'end', onCloseAutoFocus: onClosed }"
    :modal="false"
    :ui="{ content: 'min-w-40' }"
  >
    <!-- Keeps its hover look while the menu is open. -->
    <UButton
      icon="i-lucide-ellipsis-vertical"
      color="neutral"
      variant="ghost"
      :aria-label="label"
      class="data-[state=open]:bg-elevated"
    />
  </UDropdownMenu>
</template>
