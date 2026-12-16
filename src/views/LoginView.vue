<script setup lang="ts">
// Field errors show under their input; anything else (wrong credentials, network) in one Alert.
import { computed, onBeforeUnmount, onMounted, reactive, ref, useTemplateRef } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useMutation } from '@tanstack/vue-query'
import { login } from '@/api/auth'
import { ApiError } from '@/api/client'
import { errorMessage, fieldErrors, fieldMessage } from '@/api/errors'
import AuthForm from '@/components/AuthForm.vue'
import FormError from '@/components/FormError.vue'
import GoogleLogin from '@/components/GoogleLogin.vue'
import LoadingButton from '@/components/LoadingButton.vue'
import PasswordInput from '@/components/PasswordInput.vue'
import TermsNotice from '@/components/TermsNotice.vue'
import TurnstileWidget from '@/components/TurnstileWidget.vue'
import { useDelayedFlag } from '@/composables/useDelayedFlag'
import { useFieldValidation } from '@/composables/useFieldValidation'
import { useRetryCountdown } from '@/composables/useRetryCountdown'
import { safeRedirect } from '@/router/redirect'
import { useAuthStore } from '@/stores/auth'

type Field = 'email' | 'password'

// Codes the backend adds to the URL when a Google login fails.
const GOOGLE_ERRORS: Record<string, string> = {
  google_failed: 'Không đăng nhập được bằng Google. Hãy thử lại',
  google_email_taken: 'Email này đã có tài khoản. Hãy đăng nhập bằng mật khẩu',
  google_rate_limited: 'Thao tác quá nhanh, hãy thử lại sau',
}

const LABELS: Record<Field, string> = { email: 'Email', password: 'Mật khẩu' }

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

const form = reactive({ email: '', password: '' })
const formError = ref<string | null>(null)

if (typeof route.query.error === 'string') {
  formError.value = GOOGLE_ERRORS[route.query.error] ?? null
  // Dropped from the URL, so a reload doesn't show it again.
  const { error: _, ...query } = route.query
  onMounted(() => router.replace({ query }))
}

// Sent here by signup when another tab or device already created the account.
// History state rather than the query, so the email stays out of the URL.
const emailTaken = history.state?.notice === 'email-taken'
if (emailTaken && typeof history.state.email === 'string') form.email = history.state.email
const notice = ref(emailTaken ? 'Email này đã được đăng ký. Hãy đăng nhập' : null)
const authForm = useTemplateRef('authForm')

// Hidden until the backend asks for it after failed attempts; then it stays.
const showCaptcha = ref(false)
const captchaWidget = useTemplateRef('captchaWidget')
const captchaToken = ref<string | null>(null)

// No email format check on login: a bad email just fails as wrong credentials.
const { errors, blocked, onBlur, validateAll, setErrors } = useFieldValidation<Field>({
  fields: ['email', 'password'],
  value: (field) => (field === 'email' ? form.email.trim() : form.password),
  check: (field, value) => (value ? null : fieldMessage('REQUIRED', LABELS[field])),
})

const redirectQuery = computed(() => (route.query.redirect ? { redirect: route.query.redirect } : {}))

// Sent here by a 401. The backend doesn't say whether the session expired, was revoked or never existed.
// The toast stays until the user leaves this page and shows once per 401.
const toast = useToast()
const SESSION_TOAST_ID = 'session-ended'
onMounted(() => {
  if (!auth.sessionEnded) return
  auth.sessionEnded = false
  toast.add({
    id: SESSION_TOAST_ID,
    title: 'Phiên đăng nhập đã hết hạn',
    icon: 'i-lucide-clock-alert',
    color: 'warning',
    duration: 0,
    close: false,
  })
})
onBeforeUnmount(() => toast.remove(SESSION_TOAST_ID))

const { locked: rateLocked, message: retryMessage, start: startRetryCountdown } = useRetryCountdown()

const { mutate, isPending } = useMutation({
  mutationFn: login,
  onSuccess: (user) => {
    auth.setUser(user)
    // Returned so the button keeps loading until the next page is shown.
    return router.replace(safeRedirect(route.query.redirect) ?? { name: 'links' })
  },
  onError: (error) => {
    if (showCaptcha.value) {
      // A token works once, so every failed attempt needs a fresh one.
      captchaToken.value = null
      captchaWidget.value?.reset()
    }
    if (error instanceof ApiError && (error.captchaRequired || error.code === 'CAPTCHA_REQUIRED')) {
      showCaptcha.value = true
      // The widget verifies by itself; nothing for the user to do, so no message.
      if (error.code === 'CAPTCHA_REQUIRED') {
        formError.value = null
        return
      }
    }
    // A long wait counts down in place of the form error.
    if (startRetryCountdown(error)) return
    setErrors(fieldErrors(error, LABELS))
    formError.value = Object.keys(errors.value).length ? null : errorMessage(error)
    if (!formError.value) authForm.value?.focusFirstInvalid()
  },
})

const showPending = useDelayedFlag(isPending)

function onSubmit() {
  // Until the captcha is done the button does nothing; the widget shows its own state.
  if (isPending.value || rateLocked.value || (showCaptcha.value && !captchaToken.value)) return
  // Cleared on every submit, so a repeated error shows up again.
  formError.value = null
  notice.value = null
  if (!validateAll()) {
    authForm.value?.focusFirstInvalid()
    return
  }
  mutate({ email: form.email.trim(), password: form.password, captchaToken: captchaToken.value ?? undefined })
}
</script>

<template>
  <AuthForm ref="authForm" title="Đăng nhập" @submit="onSubmit">
    <UAlert v-if="notice" color="info" variant="subtle" icon="i-lucide-info" :title="notice" />
    <FormError :message="retryMessage ?? formError" />

    <GoogleLogin />

    <UFormField label="Email" :error="errors.email">
      <UInput
        v-model="form.email"
        type="email"
        autocomplete="email"
        placeholder="email@example.com"
        autofocus
        class="w-full"
        @blur="onBlur('email')"
      />
    </UFormField>

    <UFormField label="Mật khẩu" :error="errors.password">
      <PasswordInput
        v-model="form.password"
        autocomplete="current-password"
        @blur="onBlur('password')"
      />
    </UFormField>

    <TurnstileWidget
      v-if="showCaptcha"
      ref="captchaWidget"
      action="login"
      @verified="captchaToken = $event"
      @expired="captchaToken = null"
    />

    <template #actions>
      <LoadingButton
        type="submit"
        size="lg"
        block
        :loading="showPending"
        :inactive="blocked || rateLocked || (showCaptcha && !captchaToken)"
      >
        Đăng nhập
      </LoadingButton>
      <TermsNotice />
    </template>

    <template #footer>
      Chưa có tài khoản?
      <ULink :to="{ name: 'signup', query: redirectQuery }" class="font-medium text-info hover:underline">Đăng ký</ULink>
    </template>
  </AuthForm>
</template>
