<script setup lang="ts">
import { onScopeDispose, ref, watch } from 'vue'

// A form-level error (wrong credentials, network, rate limit), styled like a field error.
// Opens and closes by height, so clearing it on submit and showing it again slides instead of jumping.
const props = defineProps<{ message: string | null }>()

const DURATION = 200

// What is on screen. A new error waits until the closing slide has finished,
// so a fast answer still shows a full close and open instead of a twitch.
const shown = ref(props.message)
// Keeps the last text while closing, so it doesn't go blank mid-animation.
const text = ref(props.message)
let closedAt = 0
let timer: ReturnType<typeof setTimeout> | undefined

function show(message: string) {
  shown.value = message
  text.value = message
}

watch(
  () => props.message,
  (message) => {
    clearTimeout(timer)
    if (!message) {
      if (shown.value) closedAt = Date.now()
      shown.value = null
      return
    }
    // Already open (one error replaced by another): swap the text in place.
    if (shown.value) return show(message)
    const wait = closedAt + DURATION - Date.now()
    if (wait > 0) timer = setTimeout(() => show(message), wait)
    else show(message)
  },
)

onScopeDispose(() => clearTimeout(timer))
</script>

<template>
  <!-- Sits in a gap-4 column: -mb-4 with pb-4 inside cancels the gap while closed. -->
  <div
    class="-mb-4 grid transition-[grid-template-rows] duration-200 ease-out"
    :class="shown ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'"
    :aria-hidden="!shown"
  >
    <div class="overflow-hidden">
      <p role="alert" class="pb-4 text-sm text-error">{{ shown ? text : '' }}</p>
    </div>
  </div>
</template>
