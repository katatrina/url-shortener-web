<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { errorMessage } from '@/api/errors'
import LoadingButton from '@/components/LoadingButton.vue'
import { useDelayedFlag } from '@/composables/useDelayedFlag'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const retrying = ref(false)
// Shown right away and for at least 400ms, so a fast retry that fails again still shows it ran.
const showRetrying = useDelayedFlag(retrying, 0, 400)

async function retry() {
  retrying.value = true
  await auth.restore()
  retrying.value = false
  // The session turned out to be invalid.
  if (!auth.user && !auth.restoreError) router.replace({ name: 'login', query: { redirect: route.fullPath } })
}
</script>

<template>
  <main class="flex h-dvh flex-col items-center justify-center gap-4 bg-default p-6 text-center text-sm text-default">
    <UIcon name="i-lucide-circle-alert" class="size-8 text-muted" />
    <div>
      <h1 class="text-base font-medium text-highlighted">Không tải được tài khoản</h1>
      <p class="mt-1 text-muted">{{ errorMessage(auth.restoreError) }}</p>
    </div>
    <LoadingButton size="lg" :loading="showRetrying" @click="retry">Thử lại</LoadingButton>
  </main>
</template>
