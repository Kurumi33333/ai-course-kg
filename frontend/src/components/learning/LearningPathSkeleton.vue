<script setup lang="ts">
import { Skeleton } from '@/components/ui/skeleton'
</script>

<template>
  <div
    class="learning-path-loading"
    aria-label="加载学习路径"
    aria-live="polite"
    aria-busy="true"
  >
    <div class="learning-path-overview">
      <div class="learning-path-destination">
        <Skeleton class="h-4 w-32" />
        <Skeleton class="h-10 w-64 max-w-full" />
        <Skeleton class="h-4 w-full" />
        <Skeleton class="h-9 w-32" />
      </div>
      <div class="learning-path-route-scale">
        <Skeleton class="h-20 w-32 max-w-full" />
        <Skeleton class="h-4 w-full" />
        <div class="learning-path-metrics">
          <Skeleton class="h-10 w-full" /><Skeleton class="h-10 w-full" />
        </div>
      </div>
    </div>
    <div class="learning-path-workspace-grid">
      <div class="learning-path-guide">
        <div
          v-for="i in 2"
          :key="i"
          class="learning-path-guide-section"
        >
          <Skeleton class="h-5 w-24" />
          <Skeleton class="h-4 w-full" /><Skeleton class="h-4 w-full" />
        </div>
      </div>
      <div class="learning-path-timeline">
        <div class="learning-path-section-heading">
          <Skeleton class="h-6 w-32" />
        </div>
        <div class="path-step-list">
          <div
            v-for="i in 3"
            :key="i"
            class="path-step-card path-step-skeleton"
          >
            <Skeleton class="h-9 w-full" />
            <div class="path-step-copy">
              <Skeleton class="h-3 w-20" /><Skeleton class="h-6 w-32 max-w-full" /><Skeleton class="h-4 w-full" />
            </div>
            <Skeleton class="size-4" />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
