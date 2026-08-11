<script setup lang="ts">
import { Skeleton } from '@/components/ui/skeleton'
</script>

<template>
  <div
    class="dashboard-skeleton"
    aria-label="加载首页数据"
    aria-live="polite"
    aria-busy="true"
  >
    <span class="sr-only">加载首页数据</span>
    <div class="dashboard-skeleton-workbench">
      <Skeleton class="dashboard-skeleton-course" />
      <div class="dashboard-skeleton-workflow">
        <Skeleton
          v-for="index in 4"
          :key="index"
          class="dashboard-skeleton-step"
        />
      </div>
      <Skeleton class="dashboard-skeleton-activity" />
    </div>
  </div>
</template>
