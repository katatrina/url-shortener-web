import { computed, ref, watch, type Ref } from 'vue'

export interface FieldValidationOptions<F extends string> {
  fields: readonly F[]
  /** The value as it will be validated (e.g. trimmed). */
  value: (field: F) => string
  /** Error message, or null when valid. */
  check: (field: F, value: string) => string | null
}

/**
 * Shows errors late and clears them early:
 * - on blur, a field is checked only if it has a value (no "required" error for tabbing past) and no error yet:
 *   a shown error (maybe from the backend) stays, so the form doesn't shift under a click on a link;
 * - once a field shows an error, it's re-checked on every change, so the error goes away as soon as it's fixed;
 * - on submit, every field is checked;
 * - an error from the backend blocks submit (`blocked`) until that field changes: the same value would fail again.
 */
export function useFieldValidation<F extends string>({ fields, value, check }: FieldValidationOptions<F>) {
  const errors = ref({}) as Ref<Partial<Record<F, string>>>
  // Fields whose shown error came from the backend.
  const serverFields = ref([]) as Ref<F[]>
  const blocked = computed(() => serverFields.value.length > 0)

  function set(field: F, message: string | null) {
    const next = { ...errors.value }
    if (message) next[field] = message
    else delete next[field]
    errors.value = next
    serverFields.value = serverFields.value.filter((f) => f !== field)
  }

  for (const field of fields) {
    watch(
      () => value(field),
      (current) => {
        if (errors.value[field]) set(field, check(field, current))
      },
    )
  }

  function onBlur(field: F) {
    const current = value(field)
    if (current && !errors.value[field]) set(field, check(field, current))
  }

  /**
   * Checks every field; returns true when all are valid. When valid, errors from the last response stay
   * until the next response replaces them, so the form doesn't collapse and grow again on resubmit.
   * Returns false while `blocked`, so the same rejected value isn't sent again.
   */
  function validateAll(): boolean {
    if (blocked.value) return false
    const next: Partial<Record<F, string>> = {}
    for (const field of fields) {
      const message = check(field, value(field))
      if (message) next[field] = message
    }
    if (Object.keys(next).length === 0) return true
    errors.value = next
    return false
  }

  /** Shows errors from the backend; they block submit until their field changes. */
  function setErrors(next: Partial<Record<F, string>>) {
    errors.value = next
    serverFields.value = Object.keys(next) as F[]
  }

  function reset() {
    errors.value = {}
    serverFields.value = []
  }

  return { errors, blocked, onBlur, validateAll, setErrors, reset }
}
