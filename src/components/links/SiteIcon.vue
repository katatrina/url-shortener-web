<script setup lang="ts">
import { computed, ref } from 'vue'
import { faviconUrl } from '@/utils/favicon'

/** `icon` stands in when there is no URL or no usable favicon. */
const props = withDefaults(defineProps<{ url: string | null; icon?: string }>(), { icon: 'i-lucide-globe' })

// Google answers with a blurry 16px globe when a site has no favicon; ours is sharper.
const tooSmall = ref<string | null>(null)
const favicon = computed(() => {
  const url = props.url && faviconUrl(props.url)
  return url && url !== tooSmall.value ? url : undefined
})

// UAvatar also passes this to the fallback icon, which emits its own `load` without an event.
function onFaviconLoad(event: Event | string) {
  if (typeof event === 'string' || !(event.target instanceof HTMLImageElement)) return
  if (event.target.naturalWidth <= 16) tooSmall.value = favicon.value ?? null
}
</script>

<template>
  <!-- `class` and `ui` pass through. -->
  <UAvatar :src="favicon" alt="" :icon="icon" loading="lazy" referrerpolicy="no-referrer" @load="onFaviconLoad" />
</template>
