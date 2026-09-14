<script setup lang="ts">
import { Skeleton } from '@/components/ui/skeleton'
import { vSmoothCorner } from '../../directives/smoothCorner'
</script>

<template>
  <div
    class="w-full space-y-4 select-none"
    aria-label="加载系统用户"
    aria-live="polite"
    aria-busy="true"
  >
    <!-- Metric Stat Cards Grid Skeleton (1:1 with 3 metric cards) -->
    <div class="users-summary-strip w-full grid grid-cols-1 sm:grid-cols-3 gap-4">
      <div
        v-for="i in 3"
        :key="i"
        v-smooth-corner
        class="flex items-center gap-3.5 p-3 rounded-[var(--kg-apple-radius-surface)] border border-border/80 bg-card shadow-xs"
      >
        <Skeleton class="size-8 rounded-[var(--kg-apple-radius-control)] shrink-0" />
        <div class="space-y-1.5 flex-1 min-w-0">
          <Skeleton class="h-3.5 w-16 rounded-md" />
          <Skeleton class="h-7 w-12 rounded-md" />
        </div>
      </div>
    </div>

    <!-- User Table Workspace Card Skeleton (1:1 with Users table card) -->
    <div
      v-smooth-corner
      class="w-full rounded-[var(--kg-apple-radius-surface)] border border-border/80 bg-card shadow-xs overflow-hidden"
    >
      <!-- Header Filter Toolbar Skeleton -->
      <div class="flex flex-col gap-3 p-4 border-b border-border/60 sm:flex-row sm:items-center sm:justify-between bg-muted/20">
        <div class="space-y-1.5">
          <Skeleton class="h-5 w-32 rounded-lg" />
          <Skeleton class="h-3.5 w-48 rounded-md" />
        </div>
        <div class="flex items-center gap-2.5">
          <Skeleton class="h-8 w-48 rounded-[var(--kg-apple-radius-control)]" />
          <Skeleton class="h-8 w-24 rounded-[var(--kg-apple-radius-control)]" />
        </div>
      </div>

      <!-- Table Rows Skeleton -->
      <div class="p-0 divide-y divide-border/40">
        <div
          v-for="i in 5"
          :key="i"
          class="flex min-h-10 items-center justify-between px-3 py-2 bg-card"
        >
          <div class="flex items-center gap-3 min-w-0 flex-1">
            <Skeleton class="size-8 rounded-[var(--kg-apple-radius-control)] shrink-0" />
            <div class="space-y-1.5 flex-1 min-w-0">
              <Skeleton class="h-4 w-28 rounded-md" />
              <Skeleton class="h-3 w-40 rounded-md" />
            </div>
          </div>
          <div class="flex items-center gap-3 shrink-0">
            <Skeleton class="h-6 w-16 rounded-full" />
            <Skeleton class="h-6 w-14 rounded-full" />
            <Skeleton class="h-8 w-20 rounded-[var(--kg-apple-radius-control)]" />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
