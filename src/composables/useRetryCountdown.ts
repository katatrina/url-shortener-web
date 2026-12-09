import { computed, onScopeDispose, ref } from 'vue'
import { ApiError } from '@/api/client'
import { formatWait } from '@/api/errors'

// Shorter waits aren't worth a countdown: a retry just gets the same 429 message.
const MIN_LOCK_SECONDS = 60

/**
 * Locks a form after a 429 with a long Retry-After. While `locked`, the form ignores submits and
 * shows `message` as its form error; it goes away when the wait is over.
 */
export function useRetryCountdown() {
  const seconds = ref(0)
  let timer: ReturnType<typeof setInterval> | undefined

  function stop() {
    clearInterval(timer)
    seconds.value = 0
  }

  /** Starts the lock if `error` is a 429 with a wait of at least a minute; returns whether it did. */
  function start(error: unknown): boolean {
    if (!(error instanceof ApiError) || error.code !== 'RATE_LIMITED') return false
    if (!error.retryAfter || error.retryAfter < MIN_LOCK_SECONDS) return false
    stop()
    seconds.value = error.retryAfter
    timer = setInterval(() => {
      if (--seconds.value <= 0) stop()
    }, 1000)
    return true
  }

  onScopeDispose(stop)

  const locked = computed(() => seconds.value > 0)
  const message = computed(() => (locked.value ? `Thao tác quá nhanh, hãy thử lại sau ${formatWait(seconds.value)}` : null))

  return { locked, message, start }
}
