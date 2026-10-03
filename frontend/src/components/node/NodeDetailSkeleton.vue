<script setup lang="ts">
import { Skeleton } from '@/components/ui/skeleton'
</script>

<template>
  <div
    class="node-detail-skeleton"
    aria-label="加载知识点"
    aria-live="polite"
    aria-busy="true"
  >
    <header class="node-skeleton-header">
      <div class="node-skeleton-heading">
        <Skeleton class="node-skeleton-icon" />
        <div class="node-skeleton-copy">
          <Skeleton class="h-3.5 w-28 rounded-md" />
          <Skeleton class="h-8 w-60 rounded-lg" />
          <Skeleton class="h-4 w-96 max-w-full rounded-md" />
        </div>
      </div>
      <div class="node-skeleton-actions">
        <Skeleton class="h-8 w-20 rounded-full" />
        <Skeleton class="h-10 w-36 rounded-(--kg-apple-radius-control)" />
      </div>
    </header>

    <section class="node-learning-flow">
      <div class="node-primary-column">
        <section class="node-learning-section node-definition-panel">
          <div class="node-learning-content node-skeleton-definition">
            <Skeleton class="h-5 w-24 rounded-md" />
            <div class="node-skeleton-description-lines">
              <Skeleton class="h-4 w-full rounded-md" />
              <Skeleton class="h-4 w-5/6 rounded-md" />
            </div>
            <div class="node-skeleton-keywords">
              <Skeleton class="h-6 w-14 rounded-full" />
              <Skeleton class="h-6 w-20 rounded-full" />
            </div>
          </div>
        </section>

        <section class="node-learning-section">
          <div class="node-learning-content">
            <div class="node-panel-heading">
              <Skeleton class="h-5 w-24 rounded-md" />
              <Skeleton class="h-4 w-10 rounded-md" />
            </div>
            <div class="node-resource-list">
              <div
                v-for="resource in 4"
                :key="resource"
                class="node-resource-row node-detail-skeleton-resource"
              >
                <Skeleton class="node-detail-skeleton-resource-icon" />
                <span class="node-resource-copy">
                  <Skeleton class="h-4 w-56 max-w-full rounded-md" />
                  <Skeleton class="h-3.5 w-32 rounded-md" />
                </span>
                <Skeleton class="h-4 w-4 rounded-sm" />
              </div>
            </div>
          </div>
        </section>
      </div>

      <aside class="node-context-column">
        <section class="node-learning-section">
          <div class="node-learning-content">
            <div class="node-panel-heading">
              <Skeleton class="h-5 w-24 rounded-md" />
              <Skeleton class="h-4 w-20 rounded-md" />
            </div>
            <div class="node-skeleton-relation-list">
              <Skeleton class="node-detail-skeleton-relation" />
              <Skeleton class="node-detail-skeleton-relation" />
            </div>
          </div>
        </section>

        <section class="node-learning-section node-next-section">
          <div class="node-learning-content">
            <Skeleton class="h-5 w-20 rounded-md" />
            <Skeleton class="h-4 w-full rounded-md" />
            <Skeleton class="h-16 w-48 max-w-full rounded-(--kg-apple-radius-control)" />
          </div>
        </section>
      </aside>
    </section>
  </div>
</template>
