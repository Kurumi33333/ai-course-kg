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
    <div class="course-management-featured-skeleton">
      <div class="course-management-hero-skeleton">
        <div class="flex-1 space-y-4">
          <Skeleton class="h-3 w-20 rounded-md" />
          <Skeleton class="h-8 w-56 max-w-full rounded-md" />
          <Skeleton class="h-4 w-72 max-w-full rounded-md" />
          <Skeleton class="h-9 w-40 rounded-(--kg-apple-radius-control)" />
        </div>
        <Skeleton class="hidden h-56 w-52 rounded-(--kg-apple-radius-control) lg:block" />
      </div>
      <div class="course-management-quick-skeleton">
        <Skeleton
          v-for="i in 4"
          :key="i"
          class="h-full min-h-16 rounded-none"
        />
      </div>
    </div>
    <div class="course-management-library-skeleton">
      <div class="flex items-center justify-between">
        <Skeleton class="h-5 w-24 rounded-md" />
        <Skeleton class="h-8 w-56 rounded-(--kg-apple-radius-control)" />
      </div>
      <div
        class="course-management-course-grid"
        :class="{ 'is-dense': denseGrid }"
      >
        <CourseCardSkeleton
          v-for="i in 6"
          :key="i"
        />
      </div>
    </div>
  </div>
</template>
