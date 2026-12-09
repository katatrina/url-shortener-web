import { computed, onScopeDispose, ref } from 'vue'
import { ApiError } from '@/api/client'
import { formatWait } from '@/api/errors'

// Lock used when a 429 comes without Retry-After.
const FALLBACK_SECONDS = 5

/**
 * Locks a form after a 429 until Retry-After has passed. The countdown lives on the
 * submit button so nothing else in the form changes size while it runs.
 */
export function useRetryCountdown() {
  const seconds = ref(0)
  let timer: ReturnType<typeof setInterval> | undefined

  function stop() {
    clearInterval(timer)
    seconds.value = 0
  }

  /** Starts the lock if `error` is a 429; returns whether it did. */
  function start(error: unknown): boolean {
    if (!(error instanceof ApiError) || error.code !== 'RATE_LIMITED') return false
    stop()
    seconds.value = error.retryAfter ?? FALLBACK_SECONDS
    timer = setInterval(() => {
      if (--seconds.value <= 0) stop()
    }, 1000)
    return true
  }

  onScopeDispose(stop)

  const locked = computed(() => seconds.value > 0)
  /** Submit button text while locked, otherwise null. */
  const label = computed(() => (locked.value ? `Thử lại sau ${formatWait(seconds.value)}` : null))

  return { locked, label, start }
}
