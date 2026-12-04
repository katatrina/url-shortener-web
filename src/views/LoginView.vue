<script setup lang="ts">
// Field errors show under their input; anything else (wrong credentials, network) in one Alert.
import { computed, reactive, ref, useTemplateRef } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useMutation } from '@tanstack/vue-query'
import { login } from '@/api/auth'
import { errorMessage, fieldErrors, fieldMessage } from '@/api/errors'
import AuthForm from '@/components/AuthForm.vue'
import PasswordInput from '@/components/PasswordInput.vue'
import { useFieldValidation } from '@/composables/useFieldValidation'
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
const sessionEnded = computed(() => route.query.reason === 'session-ended')

const { mutate, isPending } = useMutation({
  mutationFn: login,
  onSuccess: (user) => {
    auth.setUser(user)
    router.replace(safeRedirect(route.query.redirect) ?? { name: 'links' })
  },
  onError: (error) => {
    setErrors(fieldErrors(error, LABELS))
    formError.value = Object.keys(errors.value).length ? null : errorMessage(error)
    if (!formError.value) authForm.value?.focusFirstInvalid()
  },
})

function onSubmit() {
  if (isPending.value) return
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
    <UAlert
      v-else-if="sessionEnded"
      role="status"
      color="neutral"
      variant="subtle"
      icon="i-lucide-info"
      title="Phiên đăng nhập đã hết hạn"
    />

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
      <UButton type="submit" size="lg" block :loading="isPending">Đăng nhập</UButton>
      <!-- /terms and /privacy show the 404 page until those pages exist. -->
      <p class="mt-3 text-center text-xs text-muted">
        Bằng việc tiếp tục, bạn đồng ý với
        <ULink to="/terms" class="whitespace-nowrap text-toned underline hover:text-highlighted">Điều khoản</ULink>
        và
        <ULink to="/privacy" class="whitespace-nowrap text-toned underline hover:text-highlighted">Chính sách quyền riêng tư</ULink>.
      </p>
    </template>

    <template #footer>
      Chưa có tài khoản?
      <ULink :to="{ name: 'signup', query: redirectQuery }" class="font-medium text-info hover:underline">Đăng ký</ULink>
    </template>
  </AuthForm>
</template>
