<script setup lang="ts">
import { Skeleton } from '@/components/ui/skeleton'
import { vSmoothCorner } from '../../directives/smoothCorner'
</script>

<template>
  <div
    class="w-full space-y-4 select-none"
    aria-label="加载知识点"
    aria-live="polite"
    aria-busy="true"
  >
    <!-- Header Area Skeleton -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border/50">
      <div class="space-y-2">
        <Skeleton class="h-3.5 w-24 rounded-md" />
        <Skeleton class="h-8 w-60 rounded-lg" />
        <Skeleton class="h-4 w-96 rounded-md" />
      </div>
      <div class="flex items-center gap-2.5 shrink-0">
        <Skeleton class="h-8 w-28 rounded-[var(--kg-apple-radius-control)]" />
        <Skeleton class="h-8 w-28 rounded-[var(--kg-apple-radius-control)]" />
      </div>
    </div>

    <!-- 2-Column Grid (Left Details + Right Relations) -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
      <div
        v-smooth-corner
        class="lg:col-span-2 rounded-[var(--kg-apple-radius-surface)] border border-border/80 bg-card p-4 shadow-xs space-y-4"
      >
        <div class="space-y-2">
          <Skeleton class="h-5 w-24 rounded-md" />
          <Skeleton class="h-4 w-full rounded-md" />
          <Skeleton class="h-4 w-5/6 rounded-md" />
          <Skeleton class="h-4 w-4/5 rounded-md" />
        </div>

        <div class="pt-4 border-t border-border/50 space-y-3">
          <Skeleton class="h-5 w-28 rounded-md" />
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div
              v-for="i in 4"
              :key="i"
              class="p-3 rounded-[var(--kg-apple-radius-control)] border border-border/60 bg-muted/20 space-y-1.5"
            >
              <Skeleton class="h-4 w-28 rounded-md" />
              <Skeleton class="h-3.5 w-20 rounded-md" />
            </div>
          </div>
        </div>
      </div>

      <div
        v-smooth-corner
        class="rounded-[var(--kg-apple-radius-surface)] border border-border/80 bg-card p-4 shadow-xs space-y-4"
      >
        <div class="space-y-3">
          <Skeleton class="h-5 w-28 rounded-md" />
          <div class="space-y-2">
            <Skeleton
              v-for="i in 3"
              :key="i"
              class="h-10 w-full rounded-[var(--kg-apple-radius-control)]"
            />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
