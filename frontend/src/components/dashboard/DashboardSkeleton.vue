<script setup lang="ts">
import { Skeleton } from '@/components/ui/skeleton'
</script>

<template>
  <div
    class="dashboard-workbench-layout select-none"
    aria-label="加载首页数据"
    aria-live="polite"
    aria-busy="true"
  >
    <span class="sr-only">加载首页数据</span>
    <section class="dashboard-course-spotlight">
      <div class="dashboard-welcome-hero">
        <div class="dashboard-welcome-content space-y-3">
          <Skeleton class="h-3 w-16" />
          <Skeleton class="h-7 w-3/4" />
          <Skeleton class="h-4 w-full" />
          <Skeleton class="h-4 w-2/3" />
          <div class="dashboard-welcome-actions">
            <Skeleton class="h-(--kg-control-height) w-28 rounded-(--workspace-control-radius)" />
          </div>
        </div>
      </div>
      <div class="dashboard-course-overview-card">
        <div class="dashboard-course-overview-card-content">
          <div class="space-y-2">
            <Skeleton class="h-4 w-16" />
            <Skeleton class="h-3 w-20" />
          </div>
          <div class="dashboard-overview-metrics grid grid-cols-3">
            <div
              v-for="i in 3"
              :key="i"
              class="metric-item space-y-2"
            >
              <Skeleton class="h-3 w-14" />
              <Skeleton class="h-7 w-10" />
            </div>
          </div>
          <Skeleton class="dashboard-overview-updated h-3 w-36" />
        </div>
      </div>
    </section>
    <div class="dashboard-workbench-tasks">
      <div class="task-board-card space-y-4">
        <Skeleton class="h-5 w-28" />
        <Skeleton class="h-3 w-full" />
        <Skeleton class="h-(--kg-control-height) w-full rounded-(--workspace-control-radius)" />
        <Skeleton
          v-for="i in 2"
          :key="i"
          class="h-(--kg-dashboard-node-row-min-height) w-full"
        />
      </div>
    </div>
    <div class="dashboard-workbench-content">
      <div class="dashboard-library-grid">
        <section
          class="dashboard-library-panel space-y-3"
        >
          <Skeleton class="h-5 w-28" />
          <Skeleton
            v-for="i in 4"
            :key="i"
            class="h-(--kg-dashboard-node-row-min-height) w-full"
          />
        </section>
      </div>
    </div>
  </div>
</template>
