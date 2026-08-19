<script setup lang="ts">
import { Skeleton } from '@/components/ui/skeleton'
import { vSmoothCorner } from '../../directives/smoothCorner'
</script>

<template>
  <div
    class="w-full space-y-6 select-none"
    aria-label="加载首页数据"
    aria-live="polite"
    aria-busy="true"
  >
    <span class="sr-only">加载首页数据</span>

    <!-- Hero Card Skeleton (1:1 with DashboardCourseOverview) -->
    <div
      v-smooth-corner
      class="relative overflow-hidden rounded-2xl border border-border/80 bg-card p-6 md:p-8 shadow-xs"
    >
      <div class="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
        <div class="space-y-3 min-w-0 flex-1">
          <div class="flex items-center gap-3">
            <Skeleton class="size-10 rounded-xl shrink-0" />
            <Skeleton class="h-8 w-48 rounded-lg" />
            <Skeleton class="h-5 w-20 rounded-full" />
          </div>
          <div class="space-y-2 max-w-3xl">
            <Skeleton class="h-4 w-full rounded-md" />
            <Skeleton class="h-4 w-3/4 rounded-md" />
          </div>
        </div>
        <div class="flex items-center gap-2.5 shrink-0">
          <Skeleton class="h-9 w-28 rounded-xl" />
          <Skeleton class="h-9 w-24 rounded-xl" />
        </div>
      </div>

      <!-- Hero Metrics Strip Skeleton (1:1 with DashboardCourseOverview mt-8) -->
      <div class="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <div
          v-for="i in 4"
          :key="i"
          class="flex items-center gap-3.5 rounded-xl border border-border/60 bg-card/80 p-4 shadow-2xs"
        >
          <Skeleton class="size-10 rounded-xl shrink-0" />
          <div class="space-y-1.5 flex-1 min-w-0">
            <Skeleton class="h-7 w-14 rounded-md" />
            <Skeleton class="h-3.5 w-16 rounded-md" />
          </div>
        </div>
      </div>
    </div>

    <!-- Workflow Steps Card Skeleton (1:1 with DashboardSectionCards) -->
    <div
      v-smooth-corner
      class="rounded-2xl border border-border/80 bg-card p-6 shadow-xs space-y-5"
    >
      <div class="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between border-b border-border/50 pb-4">
        <div class="space-y-1.5">
          <Skeleton class="h-5 w-36 rounded-md" />
          <Skeleton class="h-3.5 w-64 rounded-md" />
        </div>
        <Skeleton class="h-7 w-28 rounded-lg shrink-0" />
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div
          v-for="i in 4"
          :key="i"
          class="rounded-xl border border-border/60 bg-muted/30 p-4 space-y-3"
        >
          <div class="flex items-center justify-between">
            <Skeleton class="size-8 rounded-lg" />
            <Skeleton class="h-4 w-12 rounded-full" />
          </div>
          <Skeleton class="h-4 w-20 rounded-md" />
          <Skeleton class="h-3 w-28 rounded-md" />
        </div>
      </div>
    </div>

    <!-- Activity Table Skeleton (1:1 with DashboardActivityTable) -->
    <div
      v-smooth-corner
      class="rounded-2xl border border-border/80 bg-card p-6 shadow-xs space-y-4"
    >
      <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border/60 pb-4">
        <div class="space-y-1.5">
          <Skeleton class="h-5 w-36 rounded-lg" />
          <Skeleton class="h-3.5 w-60 rounded-md" />
        </div>
        <Skeleton class="h-8 w-44 rounded-xl" />
      </div>
      <div class="space-y-2.5 pt-2">
        <Skeleton
          v-for="i in 4"
          :key="i"
          class="h-12 w-full rounded-xl"
        />
      </div>
    </div>
  </div>
</template>
