<script setup lang="ts">
import type { Link } from '@/api/types'
import SiteIcon from './SiteIcon.vue'

defineProps<{ link: Link }>()
</script>

<template>
  <!-- A blocked destination gets no favicon request. `class` and `ui` pass through. -->
  <SiteIcon :url="link.blockedAt ? null : link.destinationUrl" :icon="link.blockedAt ? 'i-lucide-ban' : undefined" />
</template>
