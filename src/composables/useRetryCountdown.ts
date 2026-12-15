import { computed } from 'vue'
import { ApiError } from '@/api/client'
import { formatWait } from '@/api/errors'
import { useCountdown } from './useCountdown'

// Shorter waits aren't worth a countdown: a retry just gets the same 429 message.
const MIN_LOCK_SECONDS = 60

/**
 * Locks a form after a 429 with a long Retry-After. While `locked`, the form ignores submits and
 * shows `message` as its form error; it goes away when the wait is over.
 */
export function useRetryCountdown() {
  const { seconds, start: startCountdown } = useCountdown()

  /** Starts the lock if `error` is a 429 with a wait of at least a minute; returns whether it did. */
  function start(error: unknown): boolean {
    if (!(error instanceof ApiError) || error.code !== 'RATE_LIMITED') return false
    if (!error.retryAfter || error.retryAfter < MIN_LOCK_SECONDS) return false
    startCountdown(error.retryAfter)
    return true
  }

  const locked = computed(() => seconds.value > 0)
  const message = computed(() => (locked.value ? `Hãy thử lại sau ${formatWait(seconds.value)}` : null))

  return { locked, message, start }
}
