<script setup lang="ts">
import { Skeleton } from '@/components/ui/skeleton'
</script>

<template>
  <div
    class="w-full space-y-6"
    aria-label="加载首页数据"
    aria-live="polite"
    aria-busy="true"
  >
    <span class="sr-only">加载首页数据</span>

    <!-- Hero Card Skeleton (matches DashboardCourseOverview) -->
    <div class="rounded-2xl border border-border/80 bg-card p-6 shadow-xs space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div class="space-y-2">
          <Skeleton class="h-6 w-48 rounded-lg" />
          <Skeleton class="h-4 w-72 rounded-md" />
        </div>
        <div class="flex items-center gap-2">
          <Skeleton class="h-9 w-24 rounded-xl" />
          <Skeleton class="h-9 w-28 rounded-xl" />
        </div>
      </div>
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 pt-2">
        <div
          v-for="i in 4"
          :key="i"
          class="rounded-xl border border-border/60 bg-muted/30 p-3.5 space-y-2"
        >
          <Skeleton class="h-3.5 w-16 rounded-md" />
          <Skeleton class="h-6 w-20 rounded-md" />
        </div>
      </div>
    </div>

    <!-- 4 Workflow Steps Ribbon Skeleton (matches DashboardSectionCards) -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      <div
        v-for="i in 4"
        :key="i"
        class="rounded-xl border border-border/70 bg-card p-4 shadow-2xs space-y-3"
      >
        <div class="flex items-center justify-between">
          <Skeleton class="size-8 rounded-lg" />
          <Skeleton class="h-4 w-12 rounded-full" />
        </div>
        <Skeleton class="h-4 w-20 rounded-md" />
        <Skeleton class="h-3 w-32 rounded-md" />
      </div>
    </div>

    <!-- Activity Table Skeleton (matches DashboardActivityTable) -->
    <div class="rounded-2xl border border-border/80 bg-card p-5 shadow-xs space-y-4">
      <div class="flex items-center justify-between border-b border-border/50 pb-3">
        <Skeleton class="h-5 w-32 rounded-lg" />
        <Skeleton class="h-7 w-20 rounded-lg" />
      </div>
      <div class="space-y-2.5">
        <Skeleton
          v-for="i in 4"
          :key="i"
          class="h-12 w-full rounded-xl"
        />
      </div>
    </div>
  </div>
</template>
