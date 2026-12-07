<script setup lang="ts">
// Shared frame of the Privacy, Terms and Contact pages.
import { BRAND_NAME } from '@/config/brand'
import { formatDate } from '@/utils/format'

defineProps<{ title: string; updated?: string }>()
</script>

<template>
  <!-- font-sans: the legacy .public-page style still sets Open Sans. -->
  <article
    class="mx-auto max-w-2xl font-sans text-default [&_h2]:mt-8 [&_h2]:font-semibold [&_h2]:text-highlighted [&_li]:mt-1 [&_p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:ps-5"
  >
    <ULink :to="{ name: 'home' }" class="font-extrabold text-highlighted hover:text-highlighted">{{ BRAND_NAME }}</ULink>
    <h1 class="mt-8 text-3xl font-bold text-highlighted">{{ title }}</h1>
    <p v-if="updated" class="text-sm text-muted">Cập nhật lần cuối: {{ formatDate(updated) }}</p>
    <slot />
  </article>
</template>
