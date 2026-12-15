<script setup lang="ts">
// Step 2 of signup: the code from the mail creates the account.
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useMutation } from '@tanstack/vue-query'
import { resendSignupCode, signup } from '@/api/auth'
import { ApiError } from '@/api/client'
import { errorMessage, formatWait } from '@/api/errors'
import AuthForm from '@/components/AuthForm.vue'
import FormError from '@/components/FormError.vue'
import { useCountdown } from '@/composables/useCountdown'
import { useDelayedFlag } from '@/composables/useDelayedFlag'
import { useRetryCountdown } from '@/composables/useRetryCountdown'
import { safeRedirect } from '@/router/redirect'
import { useAuthStore } from '@/stores/auth'

const CODE_LENGTH = 6
// The backend sends at most one mail per email per minute.
const RESEND_WAIT_SECONDS = 60
// Wrong guesses the backend allows per mailed code.
const MAX_ATTEMPTS = 5
const GENERIC_ERROR = 'Có lỗi xảy ra'

const props = defineProps<{ email: string; password: string; ticket: string }>()
const emit = defineEmits<{
  /** Back to step 1, to change the email or start over after an error. */
  back: [message?: string]
}>()

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

const formError = ref<string | null>(null)

function errorCode(error: unknown) {
  return error instanceof ApiError ? error.code : undefined
}

function formErrorMessage(error: unknown) {
  return errorCode(error) === 'INTERNAL_SERVER_ERROR' ? GENERIC_ERROR : errorMessage(error)
}

// ---- Leaving the form ----

function appRoute() {
  return safeRedirect(route.query.redirect) ?? { name: 'links' }
}

// Another tab or device finished signing up with this email. Same browser: the session cookie
// is already here, so go straight in. Otherwise log in; the email goes in history state, not the URL.
async function onEmailTaken() {
  await auth.restore()
  if (auth.isAuthenticated) return router.replace(appRoute())
  const query = route.query.redirect ? { redirect: route.query.redirect } : {}
  return router.replace({ name: 'login', query, state: { email: props.email, notice: 'email-taken' } })
}

// ---- Entering the code ----

const pinInput = useTemplateRef('pinInput')
// One digit per box; type="number" keeps letters out.
const code = ref<(number | undefined)[]>([])
const codeValue = computed(() => code.value.join(''))
const codeError = ref<string | null>(null)
const wrongAttempts = ref(0)
// Expired or out of attempts: only a new code helps.
const codeDead = ref(false)

const { locked: rateLocked, message: retryMessage, start: startRetryCountdown } = useRetryCountdown()

const { mutate: verify, isPending } = useMutation({
  mutationFn: signup,
  onSuccess: (user) => {
    auth.setUser(user)
    // Returned so the form stays locked until the next page is shown.
    return router.replace(appRoute())
  },
  onError: (error) => {
    if (errorCode(error) === 'EMAIL_ALREADY_EXISTS') return onEmailTaken()
    // Always start over: fixing one digit of a full code would submit it again right away.
    code.value = []
    if (startRetryCountdown(error)) return
    switch (errorCode(error)) {
      case 'SIGNUP_VERIFICATION_CODE_INVALID':
        wrongAttempts.value++
        return showCodeError(wrongCodeMessage())
      case 'SIGNUP_VERIFICATION_CODE_EXPIRED':
      case 'SIGNUP_VERIFICATION_CODE_EXHAUSTED':
        codeDead.value = true
        return showCodeError(errorMessage(error))
      default:
        formError.value = formErrorMessage(error)
    }
  },
})
const showPending = useDelayedFlag(isPending)
const inputLocked = computed(() => isPending.value || rateLocked.value || codeDead.value)

/** Runs by itself once every box is filled. */
function onComplete() {
  if (inputLocked.value) return
  formError.value = null
  verify({ email: props.email, password: props.password, verificationCode: codeValue.value, ticket: props.ticket })
}

function wrongCodeMessage() {
  const left = MAX_ATTEMPTS - wrongAttempts.value
  return left > 0 ? `Mã không chính xác. Còn ${left} lần thử` : 'Mã không chính xác'
}

function showCodeError(message: string) {
  // Set after clearing the code, since a changed code clears the error.
  void nextTick(() => {
    codeError.value = message
  })
}

function focusCode() {
  pinInput.value?.inputsRef[0]?.$el?.focus()
}

// A changed code may be the right one; the old error no longer applies.
watch(codeValue, () => {
  codeError.value = null
})

// Disabled boxes lose focus, so give it back once they can be typed in again.
watch(
  inputLocked,
  (locked) => {
    if (!locked) focusCode()
  },
  { flush: 'post' },
)

// ---- Asking for another code ----

const resent = ref(false)
// Counts down until another mail may be sent; starts full, since step 1 just sent one.
const { seconds: resendWait, start: startResendWait } = useCountdown()
startResendWait(RESEND_WAIT_SECONDS)

const resendLabel = computed(() =>
  resendWait.value > 0 ? `Gửi lại mã sau ${formatWait(resendWait.value)}` : 'Gửi lại mã',
)

const { mutate: resend, isPending: resending } = useMutation({
  mutationFn: resendSignupCode,
  onSuccess: () => {
    resent.value = true
    wrongAttempts.value = 0
    codeDead.value = false
    // The code may already be empty, so the watcher won't clear this.
    codeError.value = null
    code.value = []
    startResendWait(RESEND_WAIT_SECONDS)
    void nextTick(focusCode)
  },
  onError: (error) => {
    if (errorCode(error) === 'EMAIL_ALREADY_EXISTS') return onEmailTaken()
    // No resend can work anymore: back to step 1, where what was typed is still there.
    if (errorCode(error) === 'SIGNUP_TICKET_INVALID') return emit('back', GENERIC_ERROR)
    if (error instanceof ApiError && error.code === 'RATE_LIMITED' && error.retryAfter) {
      startResendWait(error.retryAfter)
      return
    }
    formError.value = formErrorMessage(error)
  },
})

function onResend() {
  formError.value = null
  resend({ email: props.email, ticket: props.ticket })
}
</script>

<template>
  <AuthForm title="Xác thực email">
    <p class="text-muted">
      {{ resent ? 'Đã gửi mã mới tới' : 'Nhập mã gồm 6 số đã gửi tới' }}
      <span class="font-medium break-all text-highlighted">{{ email }}</span>
    </p>

    <FormError :message="retryMessage ?? formError" />

    <UFormField label="Mã xác thực" :error="codeDead ? undefined : (codeError ?? undefined)">
      <!-- Nothing to fix in locked boxes, so only the message is red. -->
      <template v-if="codeDead && codeError" #help>
        <span role="alert" class="text-error">{{ codeError }}</span>
      </template>
      <!-- Beside the label, so nothing moves when it shows up. -->
      <template #hint>
        <span role="status" class="flex items-center gap-1.5">
          <template v-if="showPending">
            <UIcon name="i-svg-spinners-bars-rotate-fade" class="size-4" />
            Đang xác thực
          </template>
        </span>
      </template>
      <UPinInput
        ref="pinInput"
        v-model="code"
        :length="CODE_LENGTH"
        type="number"
        otp
        autofocus
        :disabled="inputLocked"
        size="xl"
        class="w-full"
        :ui="{ root: 'w-full justify-between' }"
        @complete="onComplete"
      />
    </UFormField>

    <template #actions>
      <div class="flex items-center justify-between">
        <UButton type="button" color="neutral" variant="link" class="px-0" @click="emit('back')">
          Đổi email
        </UButton>
        <UButton
          type="button"
          :color="resendWait > 0 ? 'neutral' : 'info'"
          variant="link"
          class="px-0"
          :disabled="resendWait > 0 || isPending"
          :loading="resending"
          @click="onResend"
        >
          {{ resendLabel }}
        </UButton>
      </div>
    </template>
  </AuthForm>
</template>
