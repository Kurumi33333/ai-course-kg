<script setup lang="ts">
import { Skeleton } from '@/components/ui/skeleton'
</script>

<template>
  <ul
    class="review-candidate-list"
    aria-label="正在加载审核候选"
    aria-live="polite"
    aria-busy="true"
  >
    <li
      v-for="index in 4"
      :key="index"
      class="review-candidate-card"
      aria-hidden="true"
    >
      <div class="review-candidate-card-main">
        <div class="review-candidate-card-heading">
          <Skeleton class="h-4 w-40 rounded-md" />
          <Skeleton class="h-5 w-14 rounded-(--kg-apple-radius-pill)" />
        </div>
        <Skeleton class="h-3 w-3/4 rounded-md" />
        <div class="review-candidate-card-meta">
          <Skeleton class="h-3 w-36 rounded-md" />
          <div class="review-candidate-confidence">
            <Skeleton class="h-3 w-12 rounded-md" />
            <Skeleton class="h-1.5 flex-1 rounded-full" />
            <Skeleton class="h-3 w-8 rounded-md" />
          </div>
        </div>
      </div>
      <div class="review-candidate-actions">
        <Skeleton class="h-7 w-20 rounded-(--kg-apple-radius-control)" />
        <Skeleton class="h-7 w-20 rounded-(--kg-apple-radius-control)" />
        <Skeleton class="h-7 w-16 rounded-(--kg-apple-radius-control)" />
      </div>
    </li>
  </ul>
</template>
