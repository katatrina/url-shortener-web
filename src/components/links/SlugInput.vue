<script setup lang="ts">
import { SLUG_MAX_LENGTH, SLUG_MIN_LENGTH } from '@/utils/validation'
import { SHORT_DOMAIN } from './linkForm'

const slug = defineModel<string>({ required: true })
defineProps<{ error?: string; required?: boolean }>()
const emit = defineEmits<{ blur: [] }>()
</script>

<template>
  <UFormField
    label="Link rút gọn"
    :required="required"
    :help="`${SLUG_MIN_LENGTH}–${SLUG_MAX_LENGTH} ký tự: chữ cái, số, - và _`"
    :error="error"
  >
    <UFieldGroup size="lg" class="w-full">
      <!-- Fixed part of the URL: gray background and regular weight, so it doesn't read as a second label. -->
      <UBadge color="neutral" variant="outline" :label="SHORT_DOMAIN" class="bg-muted font-normal" />
      <UInput v-model="slug" color="neutral" class="w-full" :aria-label="`Slug sau ${SHORT_DOMAIN}/`" @blur="emit('blur')" />
    </UFieldGroup>
  </UFormField>
</template>
