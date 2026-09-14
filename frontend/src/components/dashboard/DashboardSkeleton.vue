<script setup lang="ts">
import { Skeleton } from '@/components/ui/skeleton'
import { vSmoothCorner } from '../../directives/smoothCorner'
</script>

<template>
  <div
    class="w-full space-y-4 select-none"
    aria-label="加载首页数据"
    aria-live="polite"
    aria-busy="true"
  >
    <span class="sr-only">加载首页数据</span>

    <!-- Hero Card Skeleton (1:1 with DashboardCourseOverview) -->
    <div
      v-smooth-corner
      class="relative overflow-hidden rounded-[var(--kg-apple-radius-surface)] border border-border/80 bg-card p-4 md:p-5 shadow-xs"
    >
      <div class="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div class="space-y-3 min-w-0 flex-1">
          <div class="flex items-center gap-3">
            <Skeleton class="size-8 rounded-[var(--kg-apple-radius-control)] shrink-0" />
            <Skeleton class="h-8 w-48 rounded-lg" />
            <Skeleton class="h-5 w-20 rounded-full" />
          </div>
          <div class="space-y-2 max-w-3xl">
            <Skeleton class="h-4 w-full rounded-md" />
            <Skeleton class="h-4 w-3/4 rounded-md" />
          </div>
        </div>
        <div class="flex items-center gap-2.5 shrink-0">
          <Skeleton class="h-8 w-28 rounded-[var(--kg-apple-radius-control)]" />
          <Skeleton class="h-8 w-24 rounded-[var(--kg-apple-radius-control)]" />
        </div>
      </div>

      <!-- Hero Metrics Strip Skeleton (1:1 with DashboardCourseOverview mt-8) -->
      <div class="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <div
          v-for="i in 4"
          :key="i"
          class="flex items-center gap-3.5 border-b border-border/60 bg-transparent p-3"
        >
          <Skeleton class="size-8 rounded-[var(--kg-apple-radius-control)] shrink-0" />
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
      class="rounded-[var(--kg-apple-radius-surface)] border border-border/80 bg-card p-4 shadow-xs space-y-4"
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
          class="rounded-[var(--kg-apple-radius-control)] border border-border/60 bg-muted/30 p-3 space-y-3"
        >
          <div class="flex items-center justify-between">
            <Skeleton class="size-8 rounded-[var(--kg-apple-radius-control)]" />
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
      class="rounded-[var(--kg-apple-radius-surface)] border border-border/80 bg-card p-4 shadow-xs space-y-4"
    >
      <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border/60 pb-4">
        <div class="space-y-1.5">
          <Skeleton class="h-5 w-36 rounded-lg" />
          <Skeleton class="h-3.5 w-60 rounded-md" />
        </div>
        <Skeleton class="h-8 w-44 rounded-[var(--kg-apple-radius-control)]" />
      </div>
      <div class="space-y-2.5 pt-2">
        <Skeleton
          v-for="i in 4"
          :key="i"
          class="h-10 w-full rounded-[var(--kg-apple-radius-control)]"
        />
      </div>
    </div>
  </div>
</template>
