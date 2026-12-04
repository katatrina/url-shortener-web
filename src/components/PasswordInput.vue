<script setup lang="ts">
// UInput with a button to show what was typed. Other attributes (autocomplete, @blur) go to UInput.
import { ref } from 'vue'

const model = defineModel<string>({ required: true })
const revealed = ref(false)
</script>

<template>
  <!-- Edge adds its own reveal button; hide it, we have ours. -->
  <UInput
    v-model="model"
    :type="revealed ? 'text' : 'password'"
    class="w-full"
    :ui="{ base: '[&::-ms-reveal]:hidden', trailing: 'pe-1' }"
  >
    <template #trailing>
      <!-- Out of the tab order so Tab goes to the next field; mousedown.prevent keeps focus in the input. -->
      <UButton
        color="neutral"
        variant="link"
        size="sm"
        tabindex="-1"
        :icon="revealed ? 'i-lucide-eye-off' : 'i-lucide-eye'"
        :aria-label="revealed ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'"
        @mousedown.prevent
        @click="revealed = !revealed"
      />
    </template>
  </UInput>
</template>
