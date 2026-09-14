<script setup lang="ts">
import { Skeleton } from '@/components/ui/skeleton'
import { vSmoothCorner } from '../../directives/smoothCorner'
</script>

<template>
  <div
    v-smooth-corner
    class="workspace-course-card course-management-course-card-skeleton select-none"
    aria-hidden="true"
  >
    <div class="course-management-course-skeleton-cover">
      <Skeleton class="size-full rounded-none" />
    </div>
    <div class="course-management-course-skeleton-copy">
      <Skeleton class="h-4 w-2/5 rounded-md" />
      <Skeleton class="h-3 w-4/5 rounded-md" />
      <Skeleton class="h-3 w-3/5 rounded-md" />
      <div class="flex items-center gap-2 pt-2">
        <Skeleton class="h-3 w-12 rounded-md" />
        <Skeleton class="h-3 w-12 rounded-md" />
      </div>
    </div>
    <Skeleton class="course-management-course-skeleton-arrow size-4 rounded-full" />
  </div>
</template>
