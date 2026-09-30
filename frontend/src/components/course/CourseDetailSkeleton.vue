<script setup lang="ts">
import { Skeleton } from '@/components/ui/skeleton'
import { vSmoothCorner } from '../../directives/smoothCorner'
</script>

<template>
  <div
    v-smooth-corner
    class="course-detail-content course-detail-skeleton app-frosted-surface workspace-stack w-full items-start select-none"
    aria-label="加载课程详情"
    aria-live="polite"
    aria-busy="true"
  >
    <div
      v-for="section in 2"
      :key="section"
      class="flex flex-col p-4 space-y-4 min-h-[280px]"
    >
      <div class="flex items-center justify-between border-b border-border/50 pb-3.5">
        <div class="space-y-1">
          <Skeleton class="h-5 w-28 rounded-lg" />
          <Skeleton class="h-3.5 w-48 rounded-md" />
        </div>
        <Skeleton class="h-8 w-24 rounded-(--kg-apple-radius-control)" />
      </div>
      <div class="space-y-2.5">
        <div
          v-for="i in 4"
          :key="i"
          class="flex min-h-10 items-center justify-between px-3 py-2 border-b border-border/60 bg-transparent"
        >
          <div class="flex items-center gap-3 min-w-0 flex-1">
            <Skeleton class="size-8 rounded-(--kg-apple-radius-control) shrink-0" />
            <div class="space-y-1.5 flex-1 min-w-0">
              <Skeleton
                class="h-4 rounded-md"
                :class="section === 1 ? 'w-40' : 'w-36'"
              />
              <Skeleton
                class="h-3 rounded-md"
                :class="section === 1 ? 'w-24' : 'w-28'"
              />
            </div>
          </div>
          <Skeleton
            class="h-6 rounded-md shrink-0 ml-2"
            :class="section === 1 ? 'w-16' : 'w-20'"
          />
        </div>
      </div>
    </div>
  </div>
</template>
