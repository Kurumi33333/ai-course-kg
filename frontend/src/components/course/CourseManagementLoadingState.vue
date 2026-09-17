<script setup lang="ts">
import { Skeleton } from '@/components/ui/skeleton'
import CourseCardSkeleton from './CourseCardSkeleton.vue'

defineProps<{
  denseGrid: boolean
}>()
</script>

<template>
  <div
    class="course-management-loading w-full select-none"
    aria-label="加载课程列表"
    aria-live="polite"
    aria-busy="true"
  >
    <div class="course-management-hero-skeleton">
      <Skeleton class="size-14 rounded-[var(--kg-apple-radius-control)]" />
      <div class="flex-1 space-y-3">
        <Skeleton class="h-3 w-20 rounded-md" />
        <Skeleton class="h-7 w-48 rounded-md" />
        <Skeleton class="h-4 w-72 max-w-full rounded-md" />
      </div>
      <Skeleton class="hidden h-28 w-56 rounded-[var(--kg-apple-radius-panel)] lg:block" />
    </div>
    <div class="course-management-quick-skeleton">
      <Skeleton
        v-for="i in 4"
        :key="i"
        class="h-16 rounded-[var(--kg-apple-radius-panel)]"
      />
    </div>
    <div class="course-management-library-skeleton">
      <div class="flex items-center justify-between">
        <Skeleton class="h-5 w-24 rounded-md" />
        <Skeleton class="h-8 w-56 rounded-[var(--kg-apple-radius-control)]" />
      </div>
      <div :class="['grid gap-3', denseGrid ? 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4' : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3']">
        <CourseCardSkeleton
          v-for="i in 6"
          :key="i"
        />
      </div>
    </div>
  </div>
</template>
