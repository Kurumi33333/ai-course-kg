<script setup lang="ts">
import { Skeleton } from '@/components/ui/skeleton'
import { vSmoothCorner } from '../../directives/smoothCorner'
</script>

<template>
  <div
    v-smooth-corner
    class="flex h-full flex-col justify-between overflow-hidden rounded-[var(--kg-apple-radius-surface)] border border-border/80 bg-card shadow-2xs select-none"
    aria-hidden="true"
  >
    <!-- Media Cover Skeleton (16:9 100% match) -->
    <div class="relative aspect-16/9 w-full overflow-hidden bg-muted/40">
      <Skeleton class="size-full rounded-none" />
      <div class="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
        <Skeleton class="h-5 w-20 rounded-full" />
        <Skeleton class="h-4 w-16 rounded-full ml-auto" />
      </div>
    </div>

    <!-- Card Body Skeleton (p-5 space-y-4 100% match) -->
    <div class="flex flex-1 flex-col justify-between p-4 space-y-4">
      <div class="space-y-2">
        <Skeleton class="h-3 w-24 rounded-md" />
        <Skeleton class="h-6 w-3/5 rounded-lg" />
        <div class="space-y-1.5 pt-1">
          <Skeleton class="h-4 w-full rounded-md" />
          <Skeleton class="h-4 w-4/5 rounded-md" />
        </div>
      </div>

      <!-- Card Footer Skeleton (100% match) -->
      <div class="mt-5 border-t border-border/50 pt-4 flex items-center justify-between gap-3 text-xs">
        <div class="flex items-center gap-1.5">
          <Skeleton class="h-5.5 w-14 rounded-md" />
          <Skeleton class="h-5.5 w-14 rounded-md" />
          <Skeleton class="h-5.5 w-14 rounded-md" />
        </div>
        <Skeleton class="h-4 w-16 rounded-md" />
      </div>
    </div>
  </div>
</template>
