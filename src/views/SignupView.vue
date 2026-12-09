<script setup lang="ts">
import { computed, reactive, ref, useTemplateRef } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useMutation } from '@tanstack/vue-query'
import { signup } from '@/api/auth'
import { ApiError } from '@/api/client'
import { errorMessage, fieldErrors, fieldMessage, rateLimitMessage, type FieldMessageOverrides } from '@/api/errors'
import type { FieldErrorCode } from '@/api/types'
import AuthForm from '@/components/AuthForm.vue'
import PasswordInput from '@/components/PasswordInput.vue'
import { useDelayedFlag } from '@/composables/useDelayedFlag'
import { useFieldValidation } from '@/composables/useFieldValidation'
import { useRetryCountdown } from '@/composables/useRetryCountdown'
import { safeRedirect } from '@/router/redirect'
import { useAuthStore } from '@/stores/auth'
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

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

const form = reactive({ email: '', password: '' })
const formError = ref<string | null>(null)
const authForm = useTemplateRef('authForm')

function message(field: Field, code: FieldErrorCode, value: string): string {
  // Within 32 characters but over the 72-byte limit (e.g. many emoji).
  if (field === 'password' && code === 'TOO_LONG' && charCount(value) <= PASSWORD_MAX_LENGTH) {
    return 'Mật khẩu quá dài, hãy bớt ký tự đặc biệt hoặc emoji'
  }
  return MESSAGES[field]?.[code] ?? fieldMessage(code, LABELS[field])
}

const { errors, onBlur, validateAll, setErrors } = useFieldValidation<Field>({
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

const { locked: rateLocked, label: rateLabel, start: startRetryCountdown } = useRetryCountdown()

const { mutate, isPending } = useMutation({
  mutationFn: signup,
  onSuccess: (user) => {
    auth.setUser(user)
    // Returned so the button keeps loading until the next page is shown.
    return router.replace(safeRedirect(route.query.redirect) ?? { name: 'links' })
  },
  onError: (error) => {
    if (startRetryCountdown(error)) {
      // Keep the last error so the form doesn't shift; the button shows the wait.
      formError.value ??= rateLimitMessage()
      return
    }
    if (error instanceof ApiError && error.code === 'EMAIL_ALREADY_EXISTS') {
      takenEmail.value = form.email.trim()
      setErrors({ email: errorMessage(error) })
      formError.value = null
      authForm.value?.focusFirstInvalid()
      return
    }
    setErrors(fieldErrors(error, LABELS, MESSAGES))
    formError.value = Object.keys(errors.value).length ? null : errorMessage(error)
    if (!formError.value) authForm.value?.focusFirstInvalid()
  },
})

const showPending = useDelayedFlag(isPending)

function onSubmit() {
  if (isPending.value || rateLocked.value) return
  if (!validateAll()) {
    formError.value = null
    authForm.value?.focusFirstInvalid()
    return
  }
  mutate({ email: form.email.trim(), password: form.password })
}
</script>

<template>
  <AuthForm ref="authForm" title="Đăng ký" @submit="onSubmit">
    <UAlert v-if="formError" role="alert" color="error" variant="subtle" icon="i-lucide-circle-alert" :title="formError" />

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

    <template #actions>
      <UButton
        type="submit"
        size="lg"
        block
        :loading="showPending"
        :disabled="rateLocked"
        :icon="rateLocked ? 'i-lucide-clock' : undefined"
        class="tabular-nums"
      >
        {{ rateLabel ?? 'Đăng ký' }}
      </UButton>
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
