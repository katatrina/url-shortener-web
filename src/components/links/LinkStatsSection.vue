<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useQuery } from '@tanstack/vue-query'
import { errorMessage } from '@/api/errors'
import { getLinkStats, linkKeys } from '@/api/links'
import type { StatsRange } from '@/api/types'
import LoadingButton from '@/components/LoadingButton.vue'
import StatCard from '@/components/StatCard.vue'
import FlagIcon from '@/components/icons/FlagIcon.vue'
import { useDelayedFlag } from '@/composables/useDelayedFlag'
import { countryName, formatDate, formatNumber, formatTime } from '@/utils/format'
import SiteIcon from './SiteIcon.vue'
import TopList from './TopList.vue'

const EMPTY_TEXT = 'Không có thống kê trong khoảng thời gian này'
const BOT_NOTE =
  'Không tính lượt truy cập tự động đã biết, như bot tìm kiếm hay ứng dụng chat tạo link preview.'

const RANGES: { value: StatsRange; label: string }[] = [
  { value: '24h', label: '24 giờ qua' },
  { value: '7d', label: '7 ngày qua' },
  { value: '30d', label: '30 ngày qua' },
  { value: '90d', label: '90 ngày qua' },
]

const props = defineProps<{ linkId: string }>()

const route = useRoute()
const router = useRouter()

const queryRange = () => RANGES.find((option) => option.value === route.query.range)?.value ?? '7d'

// Ignore query changes caused by leaving the page, which would refetch for nothing.
const range = ref<StatsRange>(queryRange())
watch(
  () => route.query.range,
  () => {
    if (route.name === 'link-detail') range.value = queryRange()
  },
)

function selectRange(next: StatsRange) {
  router.replace({ query: { ...route.query, range: next } })
}

const {
  data: stats,
  error,
  refetch,
  isFetching,
  isPlaceholderData,
} = useQuery({
  queryKey: computed(() => linkKeys.stats(props.linkId, range.value)),
  queryFn: () => getLinkStats(props.linkId, range.value),
  // Keep showing the same link's previous range while the new one loads.
  placeholderData: (previous, previousQuery) => (previousQuery?.queryKey[1] === props.linkId ? previous : undefined),
})

// Fade numbers in only when they replace a skeleton, not when they come from the cache.
const fadeIn = stats.value === undefined && 'animate-fade-in-fast'

// Shown right away and for at least 400ms, so a fast retry that fails again still shows it ran.
const retrying = useDelayedFlag(isFetching, 0, 400)

const clicks = computed(() => stats.value?.summary.clicks ?? 0)

// The range of the numbers on screen, which lags behind the selected one while it loads.
const rangeText = computed(() => RANGES.find((option) => option.value === (stats.value?.range ?? range.value))?.label)

const comparison = computed(() => {
  const previous = stats.value?.summary.previousClicks
  if (previous === null || previous === undefined) return null
  if (previous === 0) return clicks.value > 0 ? { text: 'Kỳ trước chưa có click nào' } : null
  const text = `so với kỳ trước (${formatNumber(previous)})`
  if (clicks.value === previous) return { text: `Không đổi ${text}` }
  const percent = formatNumber(Math.round((Math.abs(clicks.value - previous) / previous) * 100))
  // Darker shades than text-success and text-error, which are hard to read at this size.
  return clicks.value > previous
    ? { change: `Tăng ${percent}%`, icon: 'i-lucide-trending-up', color: 'text-(--ui-color-success-700)', text }
    : { change: `Giảm ${percent}%`, icon: 'i-lucide-trending-down', color: 'text-(--ui-color-error-600)', text }
})

const chartItems = computed(() => {
  const hourly = stats.value?.granularity === 'hour'
  return (stats.value?.timeseries ?? []).map(({ timestamp, clicks: value }) => ({
    // Unique within a range: the 24 hour range needs the day too.
    time: hourly ? `${formatTime(timestamp)} ${formatDate(timestamp).slice(0, 5)}` : formatDate(timestamp).slice(0, 5),
    clicks: value,
  }))
})

// With few clicks the axis has steps like 0.2; leave those unlabeled.
const formatClicks = (value: number) => (Number.isInteger(value) ? formatNumber(value) : '')

const countries = computed(() =>
  (stats.value?.topCountries ?? []).map(({ countryCode, clicks: count }) => ({
    key: countryCode ?? '',
    text: countryCode ? countryName(countryCode) : 'Không xác định',
    clicks: count,
  })),
)

const referrers = computed(() =>
  (stats.value?.topReferrers ?? []).map(({ referrerHost, clicks: count }) => ({
    key: referrerHost ?? '',
    text: referrerHost ?? 'Không rõ nguồn',
    url: referrerHost ? `https://${referrerHost}` : null,
    clicks: count,
  })),
)
</script>

<template>
  <section class="flex flex-col gap-4" aria-label="Thống kê">
    <div class="flex items-center justify-between gap-4">
      <div class="flex items-center gap-1">
        <h2 class="text-lg font-semibold text-highlighted">Thống kê</h2>
        <UTooltip
          :text="BOT_NOTE"
          :delay-duration="0"
          disable-closing-trigger
          :content="{ side: 'right' }"
          :ui="{ content: 'h-auto max-w-64 py-2 text-sm', text: 'whitespace-normal' }"
        >
          <UButton icon="i-lucide-circle-help" color="neutral" variant="ghost" size="xs" aria-label="Cách tính click" :ui="{ leadingIcon: 'text-muted' }" />
        </UTooltip>
      </div>
      <USelect
        :model-value="range"
        :items="RANGES"
        icon="i-lucide-calendar"
        color="neutral"
        class="w-40"
        aria-label="Khoảng thời gian"
        @update:model-value="selectRange"
      />
    </div>

    <UAlert
      v-if="error && !stats"
      role="alert"
      color="error"
      variant="subtle"
      icon="i-lucide-circle-alert"
      title="Không tải được thống kê"
      :description="errorMessage(error)"
      orientation="horizontal"
    >
      <template #actions>
        <LoadingButton color="neutral" variant="outline" :loading="retrying" @click="refetch()">Thử lại</LoadingButton>
      </template>
    </UAlert>

    <div v-else class="grid grid-cols-2 gap-4" :class="isPlaceholderData && 'opacity-60'" :aria-busy="isFetching">
      <UCard class="col-span-2" :ui="{ header: 'p-0 sm:p-0' }">
        <template #header>
          <div class="grid grid-cols-2 divide-x divide-default">
            <StatCard :label="`Click trong ${rangeText}`">
              <USkeleton v-if="!stats" class="my-1.5 h-6 w-20" />
              <span v-else :class="fadeIn">{{ formatNumber(clicks) }}</span>
              <template #detail>
                <span class="flex items-center gap-1" :class="fadeIn">
                  <span v-if="comparison?.change" class="flex shrink-0 items-center gap-1 font-medium" :class="comparison.color">
                    <UIcon :name="comparison.icon" class="size-4" />
                    {{ comparison.change }}
                  </span>
                  {{ comparison?.text ?? '\u00a0' }}
                </span>
              </template>
            </StatCard>
            <StatCard label="Tổng click">
              <USkeleton v-if="!stats" class="my-1.5 h-6 w-20" />
              <span v-else :class="fadeIn">{{ formatNumber(stats.summary.totalClicks) }}</span>
              <template #detail>Toàn thời gian</template>
            </StatCard>
          </div>
        </template>

        <div v-if="!stats" role="status" class="h-64">
          <span class="sr-only">Đang tải thống kê</span>
          <USkeleton class="size-full" />
        </div>
        <div v-else :class="fadeIn">
          <UChart
            type="area"
            :data="chartItems"
            index="time"
            :categories="[{ key: 'clicks', label: 'Click' }]"
            :format="formatClicks"
            :height="256"
            aria-label="Click theo thời gian"
          />
          <div class="sr-only">
            <table>
              <caption>Click theo thời gian</caption>
              <thead>
                <tr><th scope="col">Thời gian</th><th scope="col">Click</th></tr>
              </thead>
              <tbody>
                <tr v-for="item in chartItems" :key="item.time">
                  <th scope="row">{{ item.time }}</th>
                  <td>{{ formatNumber(item.clicks) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </UCard>

      <!-- Both lists keep the height of 5 rows, the most the API returns. -->
      <UCard title="Top quốc gia">
        <ol v-if="!stats" class="flex min-h-49 flex-col gap-1" aria-hidden="true">
          <li v-for="i in 3" :key="i" class="flex items-center justify-between gap-4 px-3 py-2">
            <USkeleton class="my-0.5 h-4 w-28" />
            <USkeleton class="my-0.5 h-4 w-14" />
          </li>
        </ol>
        <TopList v-else-if="clicks" :items="countries" :total="clicks" class="min-h-49" :class="fadeIn">
          <template #icon="{ item }"><FlagIcon :code="item.key" /></template>
        </TopList>
        <div v-else class="flex min-h-49 items-center justify-center text-center text-muted" :class="fadeIn">{{ EMPTY_TEXT }}</div>
      </UCard>

      <UCard title="Top nguồn truy cập">
        <ol v-if="!stats" class="flex min-h-49 flex-col gap-1" aria-hidden="true">
          <li v-for="i in 3" :key="i" class="flex items-center justify-between gap-4 px-3 py-2">
            <USkeleton class="my-0.5 h-4 w-28" />
            <USkeleton class="my-0.5 h-4 w-14" />
          </li>
        </ol>
        <TopList v-else-if="clicks" :items="referrers" :total="clicks" class="min-h-49" :class="fadeIn">
          <template #icon="{ item }">
            <SiteIcon
              :url="item.url"
              :icon="item.url ? undefined : 'i-lucide-link'"
              class="size-4 rounded-none bg-transparent"
              :ui="{ image: 'size-4 rounded-none object-contain', icon: 'size-4' }"
            />
          </template>
        </TopList>
        <div v-else class="flex min-h-49 items-center justify-center text-center text-muted" :class="fadeIn">{{ EMPTY_TEXT }}</div>
      </UCard>
    </div>
  </section>
</template>
