<script setup lang="ts">
// Shown on login too: continuing with Google there can create an account.
</script>

<template>
  <!-- New tab, so what's typed in the form isn't lost. -->
  <p class="mt-3 text-center text-xs text-muted">
    Bằng việc tiếp tục, bạn đồng ý với
    <ULink :to="{ name: 'terms' }" target="_blank" class="whitespace-nowrap text-toned underline hover:text-highlighted">Điều khoản</ULink>
    và
    <ULink :to="{ name: 'privacy' }" target="_blank" class="whitespace-nowrap text-toned underline hover:text-highlighted">Chính sách quyền riêng tư</ULink>
  </p>
</template>
