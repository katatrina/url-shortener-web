<script setup lang="ts">
import { computed } from 'vue'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()

// Signed-in users go back to their links; others to the home page.
const back = computed(() =>
  auth.isAuthenticated
    ? { label: 'Về trang Link', to: { name: 'links' } }
    : { label: 'Về trang chủ', to: { name: 'home' } },
)
</script>

<template>
  <!-- font-sans: the legacy .public-page style still sets Open Sans. -->
  <div class="flex justify-center pt-[15vh] font-sans">
    <UEmpty
      icon="i-lucide-file-question"
      title="Không tìm thấy trang"
      description="Trang bạn tìm không tồn tại hoặc đã bị chuyển đi"
      variant="naked"
      size="lg"
      :actions="[{ ...back, size: 'lg' }]"
    />
  </div>
</template>
