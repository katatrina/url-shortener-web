<!-- Same box and line heights as LinkRow, so nothing moves when the list arrives. -->
<template>
  <li class="flex items-center gap-4 rounded-xl border border-default px-4 py-3">
    <USkeleton class="size-10 rounded-full" />
    <div class="min-w-0 flex-1">
      <div class="py-0.5"><USkeleton class="my-0.5 h-5 w-40" /></div>
      <USkeleton class="my-0.5 h-4 w-72 max-w-full" />
    </div>
    <USkeleton class="h-4 w-20 shrink-0" />
    <div class="flex w-40 shrink-0 justify-end"><USkeleton class="h-6.5 w-28" /></div>
    <USkeleton class="size-8 shrink-0" />
  </li>
</template>
