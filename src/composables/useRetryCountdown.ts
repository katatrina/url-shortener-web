import { computed, onScopeDispose, ref } from 'vue'
import { ApiError } from '@/api/client'

// Lock used when a 429 comes without Retry-After.
const FALLBACK_SECONDS = 5

/**
 * Locks a form after a 429 until Retry-After has passed. The button keeps its look
 * and shows `label` instead of its text; the form ignores submits while `locked`.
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
  const label = computed(() => {
    if (!locked.value) return null
    const s = seconds.value
    return s < 60 ? `Thử lại sau ${s} giây` : `Thử lại sau ${Math.ceil(s / 60)} phút`
  })

  return { locked, label, start }
}
