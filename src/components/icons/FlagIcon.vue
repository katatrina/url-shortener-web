<script setup lang="ts">
import { computed } from 'vue'

/** ISO 3166-1 alpha-2 country code. Anything else shows a globe. */
const props = defineProps<{ code: string }>()

// Only the URLs are in the bundle; a flag is downloaded when it is shown.
const flags = import.meta.glob<string>('/node_modules/flag-icons/flags/4x3/??.svg', {
  eager: true,
  query: '?url&no-inline',
  import: 'default',
})

const src = computed(() => flags[`/node_modules/flag-icons/flags/4x3/${props.code.toLowerCase()}.svg`])
</script>

<template>
  <!-- The ring keeps flags with white edges visible. -->
  <img v-if="src" :src="src" alt="" width="16" height="12" class="h-3 w-4 shrink-0 rounded-xs ring ring-default" />
  <UIcon v-else name="i-lucide-globe" class="size-4 shrink-0 text-muted" />
</template>
