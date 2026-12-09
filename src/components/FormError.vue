<script setup lang="ts">
// A form-level error (wrong credentials, network, rate limit), styled like a field error.
defineProps<{ message: string | null }>()
</script>

<template>
  <p v-if="message" role="alert" class="text-sm text-error">{{ message }}</p>
</template>
