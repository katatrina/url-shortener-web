<script setup lang="ts">
import { BRAND_NAME } from '@/config/brand'
</script>

<template>
  <!-- font-sans: the legacy .public-page style still sets Open Sans. -->
  <div class="mx-auto flex min-h-[calc(100vh-4rem)] max-w-xl flex-col font-sans text-default">
    <div class="pt-[15vh] text-center">
      <p class="text-2xl font-extrabold tracking-tight text-highlighted">{{ BRAND_NAME }}</p>
      <h1 class="mt-6 text-4xl font-bold tracking-tight text-balance text-highlighted">Dịch vụ rút gọn link</h1>

      <div class="mt-8 flex justify-center gap-3">
        <UButton :to="{ name: 'signup' }" size="lg">Đăng ký</UButton>
        <UButton :to="{ name: 'login' }" size="lg" color="neutral" variant="outline">Đăng nhập</UButton>
      </div>
    </div>

    <footer class="mt-auto flex justify-center gap-6 pt-8 text-sm">
      <ULink :to="{ name: 'privacy' }" class="text-muted hover:text-highlighted">Quyền riêng tư</ULink>
      <ULink :to="{ name: 'terms' }" class="text-muted hover:text-highlighted">Điều khoản</ULink>
    </footer>
  </div>
</template>
