<script setup lang="ts">
// A button whose spinner sits over its content instead of pushing it aside, so nothing moves.
// `inactive` looks disabled but stays focusable and clickable, so a click can still point at what to fix.
defineOptions({ inheritAttrs: false })
defineProps<{ loading?: boolean; disabled?: boolean; inactive?: boolean }>()
</script>

<template>
  <UButton
    v-bind="$attrs"
    :disabled="disabled || loading"
    :aria-disabled="inactive || undefined"
    :aria-busy="loading || undefined"
    class="relative aria-disabled:opacity-25"
  >
    <!-- Hidden with opacity, so the text keeps its space and stays the button's name. -->
    <span :class="{ 'opacity-0': loading }"><slot /></span>
    <!-- Same spinner as the app's loading icon (vite.config.ts). -->
    <UIcon v-if="loading" name="i-svg-spinners-bars-rotate-fade" class="absolute inset-0 m-auto size-5" />
    <template v-if="$slots.trailing" #trailing>
      <span :class="{ 'opacity-0': loading }"><slot name="trailing" /></span>
    </template>
  </UButton>
</template>
