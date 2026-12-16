<script setup lang="ts">
// Shared frame of the login and signup pages.
import { nextTick, useTemplateRef } from 'vue'
import { BRAND_NAME, BRAND_TAGLINE } from '@/config/brand'

defineProps<{ title: string }>()
defineEmits<{ submit: [] }>()

const formEl = useTemplateRef<HTMLFormElement>('form')

/** Moves focus to the first field showing an error, once the errors have rendered. */
async function focusFirstInvalid() {
  await nextTick()
  formEl.value?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
}

defineExpose({ focusFirstInvalid })
</script>

<template>
  <!-- Less page padding, so the form with a captcha fits on a laptop screen. -->
  <div class="isolate -my-2 flex justify-center text-sm text-default">
    <!-- Faint dot grid that fades out toward the edges, so the page isn't a blank sheet. -->
    <div
      aria-hidden="true"
      class="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(var(--ui-border-accented)_1px,transparent_1px)] bg-size-[20px_20px] mask-[radial-gradient(ellipse_at_center,black_30%,transparent_70%)]"
    />

    <div class="flex w-full max-w-100 flex-col gap-6">
      <div class="flex flex-col items-center text-center">
        <ULink :to="{ name: 'home' }" class="text-3xl font-extrabold tracking-tight text-highlighted hover:text-highlighted">
          {{ BRAND_NAME }}
        </ULink>
        <p v-if="BRAND_TAGLINE" class="mt-2 text-muted">{{ BRAND_TAGLINE }}</p>
      </div>

      <!-- Only the form fades in; the brand above stays put when switching between login and signup. -->
      <div class="flex animate-fade-in flex-col gap-6">
        <UCard class="shadow-sm">
          <h1 class="text-xl font-semibold text-highlighted">{{ title }}</h1>
          <form ref="form" class="mt-4 flex flex-col gap-4" novalidate @submit.prevent="$emit('submit')">
            <slot />
            <div><slot name="actions" /></div>
          </form>
        </UCard>

        <p v-if="$slots.footer" class="text-center text-muted"><slot name="footer" /></p>
      </div>
    </div>
  </div>
</template>
