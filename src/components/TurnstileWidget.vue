<script lang="ts">
const SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
// A script still loading after this counts as failed (e.g. a hanging network).
const SCRIPT_LOAD_TIMEOUT_MS = 10_000

// Shared by every widget, so the script loads once per app.
let scriptPromise: Promise<Turnstile> | null = null

function loadTurnstile(): Promise<Turnstile> {
  // A script that timed out may still have finished loading later.
  if (window.turnstile) return Promise.resolve(window.turnstile)

  scriptPromise ??= new Promise<Turnstile>((resolve, reject) => {
    const turnstileScript = document.createElement('script')

    const failLoad = (reason: string) => {
      clearTimeout(loadTimer)
      // Allows the next attempt to start over.
      scriptPromise = null
      turnstileScript.remove()
      reject(new Error(reason))
    }
    const loadTimer = setTimeout(() => failLoad('turnstile script timed out'), SCRIPT_LOAD_TIMEOUT_MS)

    turnstileScript.src = SCRIPT_URL
    turnstileScript.onload = () => {
      clearTimeout(loadTimer)
      if (window.turnstile) resolve(window.turnstile)
      else failLoad('turnstile missing')
    }
    turnstileScript.onerror = () => failLoad('turnstile script failed to load')
    document.head.appendChild(turnstileScript)
  })
  return scriptPromise
}
</script>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue'

const props = defineProps<{ action: string }>()

const emit = defineEmits<{
  verified: [token: string]
  expired: []
}>()

const widgetContainer = useTemplateRef('widgetContainer')
// The script was blocked (e.g. by an ad blocker) or Cloudflare didn't answer.
const widgetLoadFailed = ref(false)
let turnstileApi: Turnstile | null = null
let widgetId: string | undefined
let unmounted = false

async function mountWidget() {
  widgetLoadFailed.value = false
  try {
    turnstileApi = await loadTurnstile()
  } catch {
    if (unmounted) return
    widgetLoadFailed.value = true
    emit('expired')
    return
  }
  if (unmounted || !widgetContainer.value) return

  widgetId = turnstileApi.render(widgetContainer.value, {
    sitekey: import.meta.env.VITE_TURNSTILE_SITE_KEY,
    action: props.action,
    theme: 'auto',
    language: 'vi',
    // Same width as the inputs and the submit button.
    size: 'flexible',
    callback: (token) => emit('verified', token),
    'expired-callback': () => emit('expired'),
    // The widget shows its own error and retries.
    'error-callback': () => emit('expired'),
  })
}

onMounted(mountWidget)

onBeforeUnmount(() => {
  unmounted = true
  if (widgetId !== undefined) turnstileApi?.remove(widgetId)
})

/** Gets a fresh token; each token works for one request only. */
function reset() {
  if (widgetId !== undefined) turnstileApi?.reset(widgetId)
}

defineExpose({ reset })
</script>

<template>
  <div
    v-if="widgetLoadFailed"
    class="flex min-h-[65px] w-full items-center justify-between gap-3 rounded-md border border-default px-3"
  >
    <span class="text-error">Không xác minh được. Hãy thử lại sau</span>
    <UButton type="button" size="sm" color="neutral" variant="outline" @click="mountWidget">Thử lại</UButton>
  </div>
  <!-- Kept in the DOM (only hidden) so a retry can render into it right away. -->
  <!-- Reserves the widget's height so the form doesn't jump when it appears. -->
  <div v-show="!widgetLoadFailed" ref="widgetContainer" class="min-h-[65px] w-full" />
</template>
