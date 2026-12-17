<script setup lang="ts">
import { computed, nextTick, ref, useId, watch } from 'vue'
import { useMutation, useQueryClient } from '@tanstack/vue-query'
import { ApiError } from '@/api/client'
import { errorMessage, fieldErrors, fieldMessage } from '@/api/errors'
import { linkKeys, SHORT_URL_BASE, updateLink } from '@/api/links'
import type { Link, UpdateLinkRequest } from '@/api/types'
import FormError from '@/components/FormError.vue'
import LoadingButton from '@/components/LoadingButton.vue'
import { useDelayedFlag } from '@/composables/useDelayedFlag'
import { useFieldValidation } from '@/composables/useFieldValidation'
import { useRetryCountdown } from '@/composables/useRetryCountdown'
import { checkDestinationUrl, withScheme } from '@/utils/validation'
import ConfirmSlugChangeModal from './ConfirmSlugChangeModal.vue'
import { LINK_LABELS, LINK_MESSAGES, linkFieldError, type LinkField } from './linkForm'
import SlugInput from './SlugInput.vue'

const FIELDS = ['destinationUrl', 'title', 'slug'] as const

const visible = defineModel<boolean>('visible', { required: true })
const props = defineProps<{ link: Link | null }>()
const emit = defineEmits<{ saved: [link: Link]; /** The modal has closed because the link no longer exists. */ missing: [] }>()

const queryClient = useQueryClient()
const toast = useToast()
const formId = useId()

// The link as it was when the form opened: a refetch meanwhile must not change what counts as edited.
const original = ref<Link | null>(null)
const values = ref({ destinationUrl: '', title: '', slug: '' })
const formError = ref<string | null>(null)
const confirmOpen = ref(false)
let missing = false

/** The value as it will be sent. */
function current(field: LinkField): string {
  const value = values.value[field].trim()
  return field === 'destinationUrl' ? withScheme(value) : value
}

const isChanged = (field: LinkField) => current(field) !== original.value?.[field]

const { errors, blocked, onBlur, validateAll, setErrors, reset } = useFieldValidation<LinkField>({
  fields: FIELDS,
  value: current,
  check: (field, value) => {
    // An unchanged value isn't sent, so an old link that breaks a newer rule can still be edited.
    if (!isChanged(field)) return null
    if (field === 'slug' && !value) return fieldMessage('REQUIRED', LINK_LABELS.slug)
    return linkFieldError(field, value)
  },
})

const hasChanges = computed(() => FIELDS.some(isChanged))
const newShortUrl = computed(() => `${SHORT_URL_BASE}/${current('slug')}`)

// Shows the https:// that will be added, but only once the URL is valid: a half-typed one stays as typed.
function onUrlBlur() {
  onBlur('destinationUrl')
  const url = current('destinationUrl')
  if (url !== values.value.destinationUrl && !checkDestinationUrl(url)) values.value.destinationUrl = url
}

watch(visible, (open) => {
  if (!open || !props.link) return
  original.value = props.link
  const { destinationUrl, title, slug } = props.link
  values.value = { destinationUrl, title, slug }
  reset()
  formError.value = null
  confirmOpen.value = false
})

const { locked: rateLocked, message: retryMessage, start: startRetryCountdown } = useRetryCountdown()

const { mutate, isPending } = useMutation({
  mutationFn: ({ id, body }: { id: string; body: UpdateLinkRequest }) => updateLink(id, body),
  onSuccess: (link) => {
    // Update both caches right away, so they're correct even if the refetch fails.
    queryClient.setQueryData<Link[]>(linkKeys.all, (links) => links?.map((l) => (l.id === link.id ? link : l)))
    queryClient.setQueryData<Link>(linkKeys.detail(link.id), link)
    queryClient.invalidateQueries({ queryKey: linkKeys.all })
    confirmOpen.value = false
    visible.value = false
    toast.add({ title: 'Đã lưu thay đổi', icon: 'i-lucide-circle-check', color: 'success', close: false })
    emit('saved', link)
  },
  onError: (error, { id }) => {
    // Errors show in this form, next to the field they belong to.
    confirmOpen.value = false
    // A long wait counts down in place of the form error.
    if (startRetryCountdown(error)) return
    if (error instanceof ApiError && error.code === 'SLUG_ALREADY_EXISTS') {
      setErrors({ slug: errorMessage(error) })
      return
    }
    if (error instanceof ApiError && (error.code === 'DESTINATION_URL_NOT_ALLOWED' || error.code === 'DESTINATION_URL_UNSAFE')) {
      setErrors({ destinationUrl: errorMessage(error) })
      return
    }
    if (error instanceof ApiError && error.code === 'LINK_NOT_FOUND') {
      // Deleted or blocked meanwhile: nothing left to edit, so close and refresh the pages behind the form.
      queryClient.invalidateQueries({ queryKey: linkKeys.all })
      queryClient.invalidateQueries({ queryKey: linkKeys.detail(id), exact: true })
      missing = true
      visible.value = false
      toast.add({ title: errorMessage(error), icon: 'i-lucide-circle-alert', color: 'error', close: false, duration: 6000 })
      return
    }
    setErrors(fieldErrors(error, LINK_LABELS, LINK_MESSAGES))
    formError.value = Object.keys(errors.value).length ? null : errorMessage(error)
  },
})

// The lock below is immediate; only the look of it waits.
const showPending = useDelayedFlag(isPending)

function close() {
  if (!isPending.value) visible.value = false
}

function onAfterLeave() {
  if (!missing) return
  missing = false
  // After the modal has given focus back to the menu button, which is about to disappear.
  setTimeout(() => emit('missing'), 20)
}

function onSubmit() {
  if (isPending.value || rateLocked.value || !visible.value || !original.value || !hasChanges.value) return
  // Cleared on every submit, so a repeated error shows up again.
  formError.value = null
  if (!validateAll()) {
    // Moves focus to the first field showing an error, once the errors have rendered.
    nextTick(() => document.getElementById(formId)?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
    return
  }
  // Valid at this point, so the field can show the URL that is sent.
  values.value.destinationUrl = current('destinationUrl')
  // Short links ignore case, so a new casing keeps the old link working and needs no confirmation.
  if (current('slug').toLowerCase() !== original.value.slug.toLowerCase()) {
    confirmOpen.value = true
    return
  }
  save()
}

/** Sends only the edited fields. */
function save() {
  if (isPending.value || !original.value) return
  const body: UpdateLinkRequest = {}
  for (const field of FIELDS) {
    if (isChanged(field)) body[field] = current(field)
  }
  mutate({ id: original.value.id, body })
}
</script>

<template>
  <UModal
    :open="visible"
    title="Sửa link"
    :dismissible="!isPending"
    :close="{ disabled: showPending }"
    :ui="{ content: 'max-w-2xl', footer: 'bg-muted' }"
    @update:open="(open) => !open && close()"
    @after:leave="onAfterLeave"
  >
    <template #body>
      <!-- No loading-auto: it disables the fields during submit, so focus can't move to the invalid one. -->
      <UForm :id="formId" :state="values" :loading-auto="false" novalidate class="flex flex-col gap-4" @submit="onSubmit">
        <FormError :message="retryMessage ?? formError" />

        <UFormField label="URL đích" required :error="errors.destinationUrl">
          <UInput v-model="values.destinationUrl" color="neutral" type="url" autofocus class="w-full" @blur="onUrlBlur" />
        </UFormField>

        <SlugInput v-model="values.slug" required :error="errors.slug" @blur="onBlur('slug')" />

        <UFormField label="Tiêu đề" :error="errors.title">
          <UInput v-model="values.title" color="neutral" class="w-full" @blur="onBlur('title')" />
        </UFormField>
      </UForm>
    </template>

    <template #footer>
      <div class="flex w-full justify-end gap-3">
        <UButton size="lg" color="neutral" variant="outline" class="min-w-20 justify-center py-1.75" :disabled="showPending" @click="close">Hủy</UButton>
        <LoadingButton
          type="submit"
          size="lg"
          :form="formId"
          :loading="showPending && !confirmOpen"
          :inactive="!hasChanges || blocked || rateLocked"
          class="min-w-20 justify-center py-1.75"
        >
          Lưu
        </LoadingButton>
      </div>
    </template>
  </UModal>

  <ConfirmSlugChangeModal
    v-model:visible="confirmOpen"
    :old-short-url="original?.shortUrl ?? ''"
    :new-short-url="newShortUrl"
    :pending="isPending"
    @confirm="save"
  />
</template>
