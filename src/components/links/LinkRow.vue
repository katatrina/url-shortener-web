<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Link } from '@/api/types'
import ClickIcon from '@/components/icons/ClickIcon.vue'
import { faviconUrl } from '@/utils/favicon'
import { formatDate, formatNumber, formatTime, stripProtocol } from '@/utils/format'
import CopyButton from './CopyButton.vue'
import LinkActionsMenu from './LinkActionsMenu.vue'

const props = defineProps<{ link: Link; highlighted?: boolean }>()
const emit = defineEmits<{ edit: []; delete: [] }>()

// For screen readers: an untitled link goes by its short link.
const name = computed(() => props.link.title || stripProtocol(props.link.shortUrl))
// Google answers with a blurry 16px globe when a site has no favicon; ours is sharper.
const tooSmall = ref<string | null>(null)
const favicon = computed(() => {
  // A blocked destination gets no favicon request.
  if (props.link.blockedAt) return undefined
  const url = faviconUrl(props.link.destinationUrl)
  return url && url !== tooSmall.value ? url : undefined
})

// UAvatar also passes this to the globe icon, which emits its own `load` without an event.
function onFaviconLoad(event: Event | string) {
  if (typeof event === 'string' || !(event.target instanceof HTMLImageElement)) return
  if (event.target.naturalWidth <= 16) tooSmall.value = favicon.value ?? null
}

const detail = computed(() => ({ name: 'link-detail', params: { id: props.link.id } }))
</script>

<template>
  <li
    class="group flex items-center gap-4 rounded-xl border border-default px-4 py-3 transition hover:shadow-md"
    :class="highlighted && 'bg-elevated'"
  >
    <!-- Falls back to the globe when there is no favicon or it can't be loaded. -->
    <UAvatar
      :src="favicon"
      alt=""
      :icon="link.blockedAt ? 'i-lucide-ban' : 'i-lucide-globe'"
      loading="lazy"
      referrerpolicy="no-referrer"
      @load="onFaviconLoad"
      class="size-10 border border-default bg-default"
      :ui="{ image: 'size-5 rounded-none object-contain', icon: ['size-5', link.blockedAt && 'text-error'] }"
    />

    <div class="min-w-0 flex-1">
      <div class="flex items-center gap-2">
        <!-- A blocked link has no detail page, so its title is plain text. -->
        <span
          v-if="link.blockedAt"
          :title="link.title || undefined"
          class="block min-w-0 truncate py-0.5 text-base"
          :class="link.title ? 'font-semibold text-highlighted' : 'font-normal text-muted'"
        >
          {{ link.title || 'untitled' }}
        </span>
        <ULink
          v-else
          :to="detail"
          :title="link.title || undefined"
          class="block min-w-0 truncate rounded-none py-0.5 text-base hover:underline"
          :class="link.title ? 'font-semibold text-highlighted hover:text-highlighted' : 'font-normal text-muted hover:text-muted'"
        >
          {{ link.title || 'untitled' }}
        </ULink>
      </div>
      <div class="flex items-center gap-1">
        <span class="max-w-1/2 shrink-0 truncate" :title="link.shortUrl">{{ stripProtocol(link.shortUrl) }}</span>
        <CopyButton v-if="!link.blockedAt" :text="link.shortUrl" />
        <UIcon name="i-lucide-arrow-right" class="size-4 shrink-0 text-muted" />
        <!-- Not clickable: opening it would skip the block. -->
        <span v-if="link.blockedAt" class="truncate text-error" :title="link.destinationUrl">
          {{ stripProtocol(link.destinationUrl) }}
        </span>
        <!-- relative: keeps the sr-only text inside the truncated box, so it can't widen the page. -->
        <ULink
          v-else
          :to="link.destinationUrl"
          external
          target="_blank"
          rel="noopener noreferrer"
          :title="link.destinationUrl"
          class="relative truncate rounded-none text-muted hover:text-highlighted hover:underline"
        >
          {{ stripProtocol(link.destinationUrl) }}<span class="sr-only"> (mở tab mới)</span>
        </ULink>
      </div>
    </div>

    <span v-if="!link.blockedAt" class="shrink-0 text-muted tabular-nums" :title="`Ngày tạo: ${formatDate(link.createdAt)} ${formatTime(link.createdAt)}`">
      {{ formatDate(link.createdAt) }}
    </span>
    <!-- Fixed width, so the dates line up across rows. -->
    <div class="flex w-40 shrink-0 justify-end">
      <!-- A quiet badge: gray fill, blue icon once there are clicks. -->
      <ULink
        v-if="!link.blockedAt"
        raw
        :to="detail"
        class="flex items-center gap-1 rounded-md border border-default bg-muted px-1.5 py-0.5 whitespace-nowrap text-toned tabular-nums transition-colors hover:bg-elevated focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <ClickIcon class="size-4.5 shrink-0" :class="link.clicks && 'text-info'" />
        {{ formatNumber(link.clicks) }} click
      </ULink>
    </div>
    <LinkActionsMenu v-if="!link.blockedAt" :label="`Thao tác với ${name}`" @edit="emit('edit')" @delete="emit('delete')" />
    <!-- A blocked link can't be deleted; the lock shows on hover and leads to the contact page.
         Shifted left into the empty click column so the tooltip stays centered. -->
    <UTooltip
      v-else
      text="Liên hệ để mở khóa"
      :delay-duration="0"
      :content="{ side: 'top' }"
      :ui="{ content: 'h-auto text-sm' }"
    >
      <UButton
        :to="{ name: 'contact' }"
        icon="i-lucide-lock-open"
        color="neutral"
        variant="ghost"
        :aria-label="`Liên hệ để mở khóa ${name}`"
        class="shrink-0 -translate-x-16 opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
      />
    </UTooltip>
  </li>
</template>
