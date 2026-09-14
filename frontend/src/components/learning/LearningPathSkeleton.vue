<script setup lang="ts">
import { Skeleton } from '@/components/ui/skeleton'
import { vSmoothCorner } from '../../directives/smoothCorner'
</script>

<template>
  <div
    class="w-full space-y-4 select-none"
    aria-label="加载学习路径"
    aria-live="polite"
    aria-busy="true"
  >
    <!-- Path Overview Ribbon Card Skeleton -->
    <div
      v-smooth-corner
      class="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-[var(--kg-apple-radius-surface)] border border-border/80 bg-card p-4 shadow-xs"
    >
      <div class="space-y-1.5 min-w-[200px]">
        <Skeleton class="h-4.5 w-44 rounded-md" />
        <Skeleton class="h-3.5 w-64 rounded-md" />
      </div>
      <div class="flex items-center gap-4 border-t md:border-t-0 md:border-l border-border/60 pt-3 md:pt-0 md:pl-5 shrink-0">
        <Skeleton class="h-7 w-20 rounded-lg" />
        <Skeleton class="h-7 w-24 rounded-lg" />
        <Skeleton class="h-7 w-20 rounded-lg" />
      </div>
    </div>

    <!-- 2-Column Workspace Grid Skeleton -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      <!-- Left: Path Steps Timeline (lg:col-span-7 xl:col-span-8) -->
      <div
        v-smooth-corner
        class="lg:col-span-7 xl:col-span-8 flex flex-col rounded-[var(--kg-apple-radius-surface)] border border-border/80 bg-card p-4 shadow-xs space-y-4"
      >
        <div class="flex items-center justify-between border-b border-border/50 pb-3.5">
          <div class="space-y-1">
            <Skeleton class="h-5 w-24 rounded-md" />
            <Skeleton class="h-3.5 w-48 rounded-md" />
          </div>
          <Skeleton class="h-4 w-16 rounded-md" />
        </div>

        <div class="relative pl-6 space-y-4 before:absolute before:left-3.5 before:top-4 before:bottom-4 before:w-0.5 before:bg-border/60">
          <div
            v-for="i in 3"
            :key="i"
            class="relative flex items-start gap-3.5 rounded-[var(--kg-apple-radius-surface)] border border-border/80 bg-card p-4 shadow-2xs"
          >
            <div class="absolute -left-6 top-4 flex size-4 -translate-x-1/2 items-center justify-center rounded-full bg-background ring-4 ring-background">
              <Skeleton class="size-2.5 rounded-full" />
            </div>
            <Skeleton class="size-7 rounded-[var(--kg-apple-radius-control)] shrink-0" />
            <div class="space-y-2 flex-1 min-w-0">
              <div class="flex items-center justify-between gap-2">
                <Skeleton class="h-4.5 w-32 rounded-md" />
                <Skeleton class="h-5 w-16 rounded-full" />
              </div>
              <Skeleton class="h-3.5 w-full rounded-md" />
              <Skeleton class="h-3.5 w-24 rounded-md" />
            </div>
          </div>
        </div>
      </div>

      <!-- Right: Support Sidebars Skeleton (lg:col-span-5 xl:col-span-4) -->
      <div class="lg:col-span-5 xl:col-span-4 space-y-5">
        <div
          v-for="i in 2"
          :key="i"
          v-smooth-corner
          class="rounded-[var(--kg-apple-radius-surface)] border border-border/80 bg-card p-4 shadow-xs space-y-3.5"
        >
          <div class="flex items-center gap-3">
            <Skeleton class="size-8 rounded-[var(--kg-apple-radius-control)] shrink-0" />
            <div class="space-y-1.5 flex-1">
              <Skeleton class="h-4 w-28 rounded-md" />
              <Skeleton class="h-3 w-40 rounded-md" />
            </div>
          </div>
          <div class="space-y-2 pt-1">
            <Skeleton class="h-10 w-full rounded-[var(--kg-apple-radius-control)]" />
            <Skeleton class="h-10 w-full rounded-[var(--kg-apple-radius-control)]" />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
