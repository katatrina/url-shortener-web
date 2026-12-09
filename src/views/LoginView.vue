<script setup lang="ts">
// Field errors show under their input; anything else (wrong credentials, network) in one Alert.
import { computed, onBeforeUnmount, onMounted, reactive, ref, useTemplateRef } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useMutation } from '@tanstack/vue-query'
import { login } from '@/api/auth'
import { errorMessage, fieldErrors, fieldMessage, rateLimitMessage } from '@/api/errors'
import AuthForm from '@/components/AuthForm.vue'
import PasswordInput from '@/components/PasswordInput.vue'
import { useDelayedFlag } from '@/composables/useDelayedFlag'
import { useFieldValidation } from '@/composables/useFieldValidation'
import { useRetryCountdown } from '@/composables/useRetryCountdown'
import { safeRedirect } from '@/router/redirect'
import { useAuthStore } from '@/stores/auth'

type Field = 'email' | 'password'

const LABELS: Record<Field, string> = { email: 'Email', password: 'Mật khẩu' }

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

const form = reactive({ email: '', password: '' })
const formError = ref<string | null>(null)
const authForm = useTemplateRef('authForm')

// No email format check on login: a bad email just fails as wrong credentials.
const { errors, onBlur, validateAll, setErrors } = useFieldValidation<Field>({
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

const { locked: rateLocked, label: rateLabel, start: startRetryCountdown } = useRetryCountdown()

const { mutate, isPending } = useMutation({
  mutationFn: login,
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
    setErrors(fieldErrors(error, LABELS))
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
  <AuthForm ref="authForm" title="Đăng nhập" @submit="onSubmit">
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
    </UFormField>

    <UFormField label="Mật khẩu" :error="errors.password">
      <PasswordInput
        v-model="form.password"
        autocomplete="current-password"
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
        {{ rateLabel ?? 'Đăng nhập' }}
      </UButton>
    </template>

    <template #footer>
      Chưa có tài khoản?
      <ULink :to="{ name: 'signup', query: redirectQuery }" class="font-medium text-info hover:underline">Đăng ký</ULink>
    </template>
  </AuthForm>
</template>
