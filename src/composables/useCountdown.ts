import { onScopeDispose, readonly, ref } from 'vue'

/**
 * Counts whole seconds down to 0. Measures against the end time instead of counting ticks,
 * so it stays right after the page was paused (e.g. the user switched to the mail app).
 */
export function useCountdown() {
  const seconds = ref(0)
  let endsAt = 0
  let timer: ReturnType<typeof setInterval> | undefined

  function update() {
    seconds.value = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000))
    if (seconds.value === 0) clearInterval(timer)
  }

  function start(wait: number) {
    clearInterval(timer)
    endsAt = Date.now() + wait * 1000
    timer = setInterval(update, 1000)
    update()
  }

  onScopeDispose(() => clearInterval(timer))

  return { seconds: readonly(seconds), start }
}
