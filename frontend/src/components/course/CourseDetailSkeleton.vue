<script setup lang="ts">
import { Skeleton } from '@/components/ui/skeleton'
import { vSmoothCorner } from '../../directives/smoothCorner'
</script>

<template>
  <div
    class="w-full grid grid-cols-1 lg:grid-cols-2 gap-4 items-start select-none"
    aria-label="加载课程详情"
    aria-live="polite"
    aria-busy="true"
  >
    <!-- Left Workspace Skeleton (Resources) -->
    <div
      v-smooth-corner
      class="flex flex-col rounded-[var(--kg-apple-radius-surface)] border border-border/80 bg-card p-4 shadow-xs space-y-4 min-h-[380px]"
    >
      <div class="flex items-center justify-between border-b border-border/50 pb-3.5">
        <div class="space-y-1">
          <Skeleton class="h-5 w-28 rounded-lg" />
          <Skeleton class="h-3.5 w-48 rounded-md" />
        </div>
        <Skeleton class="h-8 w-24 rounded-[var(--kg-apple-radius-control)]" />
      </div>
      <div class="space-y-2.5">
        <div
          v-for="i in 4"
          :key="i"
          class="flex min-h-10 items-center justify-between px-3 py-2 border-b border-border/60 bg-transparent"
        >
          <div class="flex items-center gap-3 min-w-0 flex-1">
            <Skeleton class="size-8 rounded-[var(--kg-apple-radius-control)] shrink-0" />
            <div class="space-y-1.5 flex-1 min-w-0">
              <Skeleton class="h-4 w-40 rounded-md" />
              <Skeleton class="h-3 w-24 rounded-md" />
            </div>
          </div>
          <Skeleton class="h-6 w-16 rounded-md shrink-0 ml-2" />
        </div>
      </div>
    </div>

    <!-- Right Workspace Skeleton (Extraction) -->
    <div
      v-smooth-corner
      class="flex flex-col rounded-[var(--kg-apple-radius-surface)] border border-border/80 bg-card p-4 shadow-xs space-y-4 min-h-[380px]"
    >
      <div class="flex items-center justify-between border-b border-border/50 pb-3.5">
        <div class="space-y-1">
          <Skeleton class="h-5 w-28 rounded-lg" />
          <Skeleton class="h-3.5 w-48 rounded-md" />
        </div>
        <Skeleton class="h-8 w-24 rounded-[var(--kg-apple-radius-control)]" />
      </div>
      <div class="space-y-2.5">
        <div
          v-for="i in 4"
          :key="i"
          class="flex min-h-10 items-center justify-between px-3 py-2 border-b border-border/60 bg-transparent"
        >
          <div class="flex items-center gap-3 min-w-0 flex-1">
            <Skeleton class="size-8 rounded-[var(--kg-apple-radius-control)] shrink-0" />
            <div class="space-y-1.5 flex-1 min-w-0">
              <Skeleton class="h-4 w-36 rounded-md" />
              <Skeleton class="h-3 w-28 rounded-md" />
            </div>
          </div>
          <Skeleton class="h-6 w-20 rounded-md shrink-0 ml-2" />
        </div>
      </div>
    </div>
  </div>
</template>
