import { computed, onScopeDispose, ref } from 'vue'
import { ApiError } from '@/api/client'
import { formatWait } from '@/api/errors'

// Shorter waits aren't worth a countdown: a retry just gets the same 429 message.
const MIN_LOCK_SECONDS = 60

/**
 * Locks a form after a 429 with a long Retry-After. The button keeps its look and shows
 * `label` instead of its text; the form ignores submits while `locked`.
 */
export function useRetryCountdown() {
  const seconds = ref(0)
  let timer: ReturnType<typeof setInterval> | undefined

  function stop() {
    clearInterval(timer)
    seconds.value = 0
  }

  /** Starts the lock if `error` is a 429 with a wait of at least a minute. */
  function start(error: unknown) {
    if (!(error instanceof ApiError) || error.code !== 'RATE_LIMITED') return
    if (!error.retryAfter || error.retryAfter < MIN_LOCK_SECONDS) return
    stop()
    seconds.value = error.retryAfter
    timer = setInterval(() => {
      if (--seconds.value <= 0) stop()
    }, 1000)
  }

  onScopeDispose(stop)

  const locked = computed(() => seconds.value > 0)
  const label = computed(() => (locked.value ? `Thử lại sau ${formatWait(seconds.value)}` : null))

  return { locked, label, start }
}
