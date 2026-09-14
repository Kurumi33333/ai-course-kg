<script setup lang="ts">
import { Skeleton } from '@/components/ui/skeleton'
</script>

<template>
  <div
    class="space-y-3 select-none"
    aria-label="加载审核列表"
    aria-live="polite"
    aria-busy="true"
  >
    <!-- Desktop Table Skeleton (1:1 with Review table) -->
    <div class="hidden md:block rounded-[var(--kg-apple-radius-surface)] border border-border/70 overflow-hidden">
      <div class="bg-muted/40 p-3.5 border-b border-border/60 flex items-center justify-between">
        <Skeleton class="h-4 w-24 rounded-md" />
        <Skeleton class="h-4 w-32 rounded-md" />
      </div>
      <div class="divide-y divide-border/40 p-2 space-y-2">
        <div
          v-for="i in 5"
          :key="i"
          class="flex min-h-10 items-center justify-between px-3 py-2 gap-4"
        >
          <div class="space-y-1.5 flex-1 min-w-0">
            <Skeleton class="h-4 w-48 rounded-md" />
            <Skeleton class="h-3 w-72 rounded-md" />
          </div>
          <Skeleton class="h-6 w-20 rounded-md shrink-0" />
          <Skeleton class="h-6 w-16 rounded-md shrink-0" />
          <Skeleton class="h-8 w-28 rounded-[var(--kg-apple-radius-control)] shrink-0" />
        </div>
      </div>
    </div>

    <!-- Mobile Cards Skeleton -->
    <div class="md:hidden space-y-3">
      <div
        v-for="i in 4"
        :key="i"
        class="rounded-[var(--kg-apple-radius-surface)] border border-border/70 bg-card p-4 space-y-3 shadow-2xs"
      >
        <div class="flex items-start justify-between gap-3">
          <div class="space-y-1.5 flex-1">
            <Skeleton class="h-4 w-36 rounded-md" />
            <Skeleton class="h-3 w-24 rounded-md" />
          </div>
          <Skeleton class="h-6 w-16 rounded-md shrink-0" />
        </div>
        <Skeleton class="h-2 w-full rounded-full" />
        <div class="flex items-center justify-end gap-2 pt-1 border-t border-border/40">
          <Skeleton class="h-7.5 w-16 rounded-lg" />
          <Skeleton class="h-7.5 w-16 rounded-lg" />
        </div>
      </div>
    </div>
  </div>
</template>
