import { onScopeDispose, readonly, ref, watch, type Ref } from 'vue'

/**
 * Follows `source`, but turns on only after it has been on for `delay` ms, and once on stays on for at least `minOn` ms.
 * The delay keeps spinners from flashing on fast requests; `minOn` makes a fast retry still visible.
 */
export function useDelayedFlag(source: Ref<boolean>, delay = 200, minOn = 0) {
  const flag = ref(false)
  let timer: ReturnType<typeof setTimeout> | undefined
  let shownAt = 0

  function turnOn() {
    flag.value = true
    shownAt = Date.now()
  }

  watch(
    source,
    (on) => {
      clearTimeout(timer)
      if (on) {
        if (flag.value) return
        if (delay > 0) timer = setTimeout(turnOn, delay)
        else turnOn()
      } else if (flag.value) {
        const left = shownAt + minOn - Date.now()
        if (left > 0) timer = setTimeout(() => (flag.value = false), left)
        else flag.value = false
      }
    },
    { immediate: true },
  )

  onScopeDispose(() => clearTimeout(timer))

  return readonly(flag)
}
