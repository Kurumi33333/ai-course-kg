<script setup lang="ts">
import { Skeleton } from '@/components/ui/skeleton'
import { vSmoothCorner } from '../../directives/smoothCorner'

const groups = [
  { id: 'admin', rows: 2 },
  { id: 'learner', rows: 4 },
]
</script>

<template>
  <div
    class="w-full select-none"
    aria-label="加载系统用户"
    aria-live="polite"
    aria-busy="true"
  >
    <div
      v-smooth-corner
      class="workspace-section w-full overflow-hidden space-y-0"
    >
      <div class="flex flex-col gap-3.5 p-4 border-b border-border/60 sm:flex-row sm:items-center sm:justify-between bg-card">
        <div class="space-y-1.5">
          <Skeleton class="h-6 w-36 rounded-lg" />
          <Skeleton class="h-4 w-56 rounded-md" />
        </div>
        <div class="flex items-center gap-2.5">
          <Skeleton class="h-8 w-48 rounded-(--kg-apple-radius-control)" />
          <Skeleton class="h-8 w-24 rounded-(--kg-apple-radius-control)" />
        </div>
      </div>

      <div class="flex min-h-10 items-center gap-4 border-b border-border/60 bg-muted/20 px-4 py-3">
        <Skeleton class="h-3.5 w-20" />
        <Skeleton class="h-3.5 w-16" />
        <Skeleton class="h-3.5 w-12" />
        <Skeleton class="h-3.5 w-12" />
        <Skeleton class="ml-auto h-3.5 w-12" />
      </div>

      <div class="divide-y divide-border/40">
        <section
          v-for="group in groups"
          :key="group.id"
        >
          <div class="flex min-h-10 items-center gap-2 bg-muted/50 px-4 py-2.5">
            <Skeleton class="size-4 rounded-sm" />
            <Skeleton class="h-4 w-20" />
          </div>
          <div
            v-for="i in group.rows"
            :key="i"
            class="flex min-h-14 items-center justify-between gap-4 px-3 py-2 bg-card"
          >
            <div class="flex min-w-0 flex-1 items-center gap-3">
              <Skeleton class="size-8 shrink-0 rounded-(--kg-apple-radius-control)" />
              <div class="min-w-0 flex-1 space-y-1.5">
                <Skeleton class="h-4 w-28 rounded-md" />
                <Skeleton class="h-3 w-40 rounded-md" />
              </div>
            </div>
            <Skeleton class="hidden h-4 w-20 md:block" />
            <Skeleton class="h-6 w-12 rounded-full" />
            <Skeleton class="h-6 w-14 rounded-full" />
            <div class="hidden items-center gap-2 sm:flex">
              <Skeleton class="h-8 w-24 rounded-(--kg-apple-radius-control)" />
              <Skeleton class="h-8 w-16 rounded-(--kg-apple-radius-control)" />
            </div>
          </div>
        </section>
      </div>

      <div class="flex min-h-14 items-center justify-between border-t border-border/60 bg-muted/10 p-4">
        <Skeleton class="h-4 w-28" />
        <div class="flex items-center gap-2">
          <Skeleton class="h-8 w-20 rounded-(--kg-apple-radius-control)" />
          <Skeleton class="h-8 w-20 rounded-(--kg-apple-radius-control)" />
        </div>
      </div>
    </div>
  </div>
</template>
