<script setup lang="ts">
import { computed, reactive, ref, useTemplateRef } from 'vue'
import { useRoute } from 'vue-router'
import { useMutation } from '@tanstack/vue-query'
import { sendSignupCode } from '@/api/auth'
import { ApiError } from '@/api/client'
import { errorMessage, fieldErrors, fieldMessage, type FieldMessageOverrides } from '@/api/errors'
import type { FieldErrorCode } from '@/api/types'
import AuthForm from '@/components/AuthForm.vue'
import FormError from '@/components/FormError.vue'
import LoadingButton from '@/components/LoadingButton.vue'
import PasswordInput from '@/components/PasswordInput.vue'
import SignupCodeForm from '@/components/SignupCodeForm.vue'
import TurnstileWidget from '@/components/TurnstileWidget.vue'
import { useDelayedFlag } from '@/composables/useDelayedFlag'
import { useFieldValidation } from '@/composables/useFieldValidation'
import { useRetryCountdown } from '@/composables/useRetryCountdown'
import {
  charCount,
  checkEmail,
  checkPassword,
  EMAIL_MAX_LENGTH,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from '@/utils/validation'

type Field = 'email' | 'password'

const LABELS: Record<Field, string> = { email: 'Email', password: 'Mật khẩu' }
const PASSWORD_LENGTH_MESSAGE = `Mật khẩu cần từ ${PASSWORD_MIN_LENGTH} đến ${PASSWORD_MAX_LENGTH} ký tự`
const MESSAGES: FieldMessageOverrides = {
  email: { TOO_LONG: `Email tối đa ${EMAIL_MAX_LENGTH} ký tự` },
  password: { TOO_SHORT: PASSWORD_LENGTH_MESSAGE, TOO_LONG: PASSWORD_LENGTH_MESSAGE },
}

const route = useRoute()

const form = reactive({ email: '', password: '' })
const formError = ref<string | null>(null)
const authForm = useTemplateRef('authForm')
const captchaWidget = useTemplateRef('captchaWidget')
const captchaToken = ref<string | null>(null)

// Step 2 starts once a code was mailed; it keeps the email and password the code was sent for, and its ticket.
const sentTo = ref<{ email: string; password: string; ticket: string } | null>(null)

function message(field: Field, code: FieldErrorCode, value: string): string {
  // Within 32 characters but over the 72-byte limit (e.g. many emoji).
  if (field === 'password' && code === 'TOO_LONG' && charCount(value) <= PASSWORD_MAX_LENGTH) {
    return 'Mật khẩu quá dài, hãy bớt ký tự đặc biệt hoặc emoji'
  }
  return MESSAGES[field]?.[code] ?? fieldMessage(code, LABELS[field])
}

const { errors, blocked, onBlur, validateAll, setErrors } = useFieldValidation<Field>({
  fields: ['email', 'password'],
  value: (field) => (field === 'email' ? form.email.trim() : form.password),
  check: (field, value) => {
    const code = field === 'email' ? checkEmail(value) : checkPassword(value)
    return code && message(field, code, value)
  },
})

// The email the backend said is taken; the error (and its login link) goes away once the email changes.
const takenEmail = ref<string | null>(null)
const emailTaken = computed(() => Boolean(errors.value.email) && takenEmail.value === form.email.trim())
const redirectQuery = computed(() => (route.query.redirect ? { redirect: route.query.redirect } : {}))

const { locked: rateLocked, message: retryMessage, start: startRetryCountdown } = useRetryCountdown()

const { mutate, isPending } = useMutation({
  mutationFn: sendSignupCode,
  onSuccess: ({ ticket }, { email, password }) => {
    captchaToken.value = null
    sentTo.value = { email, password, ticket }
  },
  onError: (error) => {
    // A token works once, so every failed attempt needs a fresh one.
    captchaToken.value = null
    captchaWidget.value?.reset()
    // A long wait counts down in place of the form error.
    if (startRetryCountdown(error)) return
    if (error instanceof ApiError && error.code === 'EMAIL_ALREADY_EXISTS') {
      showEmailTaken(errorMessage(error))
      return
    }
    setErrors(fieldErrors(error, LABELS, MESSAGES))
    formError.value = Object.keys(errors.value).length ? null : errorMessage(error)
    if (!formError.value) authForm.value?.focusFirstInvalid()
  },
})

function showEmailTaken(message: string) {
  takenEmail.value = form.email.trim()
  setErrors({ email: message })
  formError.value = null
  authForm.value?.focusFirstInvalid()
}

/** Back from step 2, to fix the email or after an error; what was typed is still there. */
function backToDetails(message?: string) {
  sentTo.value = null
  formError.value = message ?? null
}

const showPending = useDelayedFlag(isPending)

function onSubmit() {
  // Until the captcha is done the button does nothing; the widget shows its own state.
  if (isPending.value || rateLocked.value || !captchaToken.value) return
  // Cleared on every submit, so a repeated error shows up again.
  formError.value = null
  if (!validateAll()) {
    authForm.value?.focusFirstInvalid()
    return
  }
  mutate({ email: form.email.trim(), password: form.password, captchaToken: captchaToken.value })
}
</script>

<template>
  <SignupCodeForm
    v-if="sentTo"
    :email="sentTo.email"
    :password="sentTo.password"
    :ticket="sentTo.ticket"
    @back="backToDetails"
  />
  <AuthForm v-else ref="authForm" title="Đăng ký" @submit="onSubmit">
    <FormError :message="retryMessage ?? formError" />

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
      <template v-if="emailTaken" #error>
        {{ errors.email }}
        <ULink :to="{ name: 'login', query: redirectQuery }" class="font-medium text-info hover:underline">Đăng nhập</ULink>
      </template>
    </UFormField>

    <UFormField
      label="Mật khẩu"
      :help="`${PASSWORD_MIN_LENGTH}–${PASSWORD_MAX_LENGTH} ký tự`"
      :error="errors.password"
    >
      <PasswordInput
        v-model="form.password"
        autocomplete="new-password"
        @blur="onBlur('password')"
      />
    </UFormField>

    <TurnstileWidget
      ref="captchaWidget"
      action="signup"
      @verified="captchaToken = $event"
      @expired="captchaToken = null"
    />

    <template #actions>
      <LoadingButton
        type="submit"
        size="lg"
        block
        :loading="showPending"
        :inactive="blocked || rateLocked || !captchaToken"
      >
        Đăng ký
      </LoadingButton>
      <!-- New tab, so what's typed in the form isn't lost. -->
      <p class="mt-3 text-center text-xs text-muted">
        Bằng việc đăng ký, bạn đồng ý với
        <ULink :to="{ name: 'terms' }" target="_blank" class="whitespace-nowrap text-toned underline hover:text-highlighted">Điều khoản</ULink>
        và
        <ULink :to="{ name: 'privacy' }" target="_blank" class="whitespace-nowrap text-toned underline hover:text-highlighted">Chính sách quyền riêng tư</ULink>
      </p>
    </template>

    <template #footer>
      Đã có tài khoản?
      <ULink :to="{ name: 'login', query: redirectQuery }" class="font-medium text-info hover:underline">Đăng nhập</ULink>
    </template>
  </AuthForm>
</template>
