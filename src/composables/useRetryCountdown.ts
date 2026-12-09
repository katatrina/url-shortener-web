import { computed, onScopeDispose, ref } from 'vue'
import { ApiError } from '@/api/client'
import { rateLimitMessage } from '@/api/errors'

// Lock used when a 429 comes without Retry-After.
const FALLBACK_SECONDS = 5

/** Locks a form after a 429 until Retry-After has passed, with a message that counts down. */
export function useRetryCountdown() {
  const seconds = ref(0)
  const exact = ref(false)
  let timer: ReturnType<typeof setInterval> | undefined

  function stop() {
    clearInterval(timer)
    seconds.value = 0
  }

  /** Starts the lock if `error` is a 429; returns whether it did. */
  function start(error: unknown): boolean {
    if (!(error instanceof ApiError) || error.code !== 'RATE_LIMITED') return false
    stop()
    exact.value = error.retryAfter !== undefined
    seconds.value = error.retryAfter ?? FALLBACK_SECONDS
    timer = setInterval(() => {
      if (--seconds.value <= 0) stop()
    }, 1000)
    return true
  }

  onScopeDispose(stop)

  const locked = computed(() => seconds.value > 0)
  const message = computed(() => (locked.value ? rateLimitMessage(exact.value ? seconds.value : undefined) : null))

  return { locked, message, start }
}
