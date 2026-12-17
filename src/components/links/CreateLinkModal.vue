<script setup lang="ts">
import { nextTick, ref, useId, watch } from 'vue'
import { useMutation, useQueryClient } from '@tanstack/vue-query'
import { ApiError } from '@/api/client'
import { errorMessage, fieldErrors } from '@/api/errors'
import { createLink, linkKeys } from '@/api/links'
import type { CreateLinkRequest, Link } from '@/api/types'
import FormError from '@/components/FormError.vue'
import LoadingButton from '@/components/LoadingButton.vue'
import { useDelayedFlag } from '@/composables/useDelayedFlag'
import { useFieldValidation } from '@/composables/useFieldValidation'
import { useRetryCountdown } from '@/composables/useRetryCountdown'
import { checkDestinationUrl, withScheme } from '@/utils/validation'
import { LINK_LABELS, LINK_MESSAGES, linkFieldError, type LinkField } from './linkForm'
import SlugInput from './SlugInput.vue'

const visible = defineModel<boolean>('visible', { required: true })
const props = defineProps<{ initialUrl?: string }>()
const emit = defineEmits<{ created: [link: Link] }>()

const queryClient = useQueryClient()
const toast = useToast()
const formId = useId()

const values = ref({ destinationUrl: '', title: '', slug: '' })
const formError = ref<string | null>(null)

const { errors, blocked, onBlur, validateAll, setErrors, reset } = useFieldValidation<LinkField>({
  fields: ['destinationUrl', 'title', 'slug'],
  // The URL is checked as it will be sent: with https:// added when the scheme is missing.
  value: (field) => (field === 'destinationUrl' ? withScheme(values.value[field].trim()) : values.value[field].trim()),
  check: linkFieldError,
})

// Shows the https:// that will be added, but only once the URL is valid: a half-typed one stays as typed.
function onUrlBlur() {
  onBlur('destinationUrl')
  const url = withScheme(values.value.destinationUrl.trim())
  if (url !== values.value.destinationUrl && !checkDestinationUrl(url)) values.value.destinationUrl = url
}

watch(visible, (open) => {
  if (!open) return
  Object.assign(values.value, { destinationUrl: props.initialUrl ?? '', title: '', slug: '' })
  reset()
  formError.value = null
})

const { locked: rateLocked, message: retryMessage, start: startRetryCountdown } = useRetryCountdown()

const { mutate, isPending } = useMutation({
  mutationFn: createLink,
  onSuccess: (link) => {
    // Update the list right away, so it's correct even if the refetch fails.
    queryClient.setQueryData<Link[]>(linkKeys.all, (links) => links && [link, ...links.filter(({ id }) => id !== link.id)])
    queryClient.invalidateQueries({ queryKey: linkKeys.all })
    visible.value = false
    toast.add({ title: 'Đã tạo link', icon: 'i-lucide-circle-check', color: 'success', close: false })
    emit('created', link)
  },
  onError: (error) => {
    // A long wait counts down in place of the form error.
    if (startRetryCountdown(error)) return
    if (error instanceof ApiError && error.code === 'SLUG_ALREADY_EXISTS') {
      setErrors({ slug: errorMessage(error) })
      formError.value = null
      return
    }
    if (error instanceof ApiError && (error.code === 'DESTINATION_URL_NOT_ALLOWED' || error.code === 'DESTINATION_URL_UNSAFE')) {
      setErrors({ destinationUrl: errorMessage(error) })
      formError.value = null
      return
    }
    if (error instanceof ApiError && error.code === 'LINK_QUOTA_EXCEEDED') {
      // The link list's count is stale; refresh it so the quota state shows there too.
      queryClient.invalidateQueries({ queryKey: linkKeys.all })
    }
    setErrors(fieldErrors(error, LINK_LABELS, LINK_MESSAGES))
    formError.value = Object.keys(errors.value).length ? null : errorMessage(error)
  },
})

const showPending = useDelayedFlag(isPending)

function onSubmit() {
  if (isPending.value || rateLocked.value || !visible.value) return
  // Cleared on every submit, so a repeated error shows up again.
  formError.value = null
  if (!validateAll()) {
    // Moves focus to the first field showing an error, once the errors have rendered.
    nextTick(() => document.getElementById(formId)?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
    return
  }
  // Valid at this point, so the field can show the URL that is sent.
  values.value.destinationUrl = withScheme(values.value.destinationUrl.trim())
  const body = {
    destinationUrl: values.value.destinationUrl,
    title: values.value.title.trim(),
    slug: values.value.slug.trim(),
  }

  // An empty slug must be left out: the backend rejects "" as too short.
  const request: CreateLinkRequest = { destinationUrl: body.destinationUrl, title: body.title }
  if (body.slug) request.slug = body.slug
  mutate(request)
}
</script>

<template>
  <UModal v-model:open="visible" title="Link mới" :ui="{ content: 'max-w-2xl', footer: 'bg-muted' }">
    <template #body>
      <!-- No loading-auto: it disables the fields during submit, so focus can't move to the invalid one. -->
      <UForm :id="formId" :state="values" :loading-auto="false" novalidate class="flex flex-col gap-4" @submit="onSubmit">
        <FormError :message="retryMessage ?? formError" />

        <UFormField label="URL đích" required :error="errors.destinationUrl">
          <UInput
            v-model="values.destinationUrl"
            color="neutral"
            type="url"
            placeholder="example.com/trang-can-rut-gon"
            autofocus
            class="w-full"
            @blur="onUrlBlur"
          />
        </UFormField>

        <SlugInput v-model="values.slug" :error="errors.slug" @blur="onBlur('slug')" />

        <UFormField label="Tiêu đề" :error="errors.title">
          <UInput v-model="values.title" color="neutral" class="w-full" @blur="onBlur('title')" />
        </UFormField>
      </UForm>
    </template>

    <template #footer>
      <div class="flex w-full justify-end gap-3">
        <UButton size="lg" color="neutral" variant="outline" class="min-w-20 justify-center py-1.75" @click="visible = false">Hủy</UButton>
        <LoadingButton
          type="submit"
          size="lg"
          :form="formId"
          :loading="showPending"
          :inactive="blocked || rateLocked"
          class="min-w-20 justify-center py-1.75 pe-2"
        >
          Tạo link
          <!-- Enter in any field submits the form. -->
          <template #trailing>
            <span aria-hidden="true" class="flex rounded-sm border border-current/25 p-0.5">
              <UIcon name="i-lucide-corner-down-left" class="size-3.5 opacity-80" />
            </span>
          </template>
        </LoadingButton>
      </div>
    </template>
  </UModal>
</template>
