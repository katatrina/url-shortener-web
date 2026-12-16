<script setup lang="ts">
// Logs in or signs up, whichever the Google account needs, so both pages show the same button.
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { googleLoginUrl } from '@/api/auth'
import GoogleIcon from '@/components/icons/GoogleIcon.vue'
import { safeRedirect } from '@/router/redirect'

const route = useRoute()
const url = computed(() => googleLoginUrl(safeRedirect(route.query.redirect)))
</script>

<template>
  <div class="flex flex-col gap-4">
    <UButton :to="url" external target="_self" color="neutral" variant="outline" size="lg" block>
      <template #leading><GoogleIcon class="size-5" /></template>
      Tiếp tục với Google
    </UButton>
    <USeparator label="hoặc" :ui="{ label: 'text-xs font-normal text-muted' }" />
  </div>
</template>
