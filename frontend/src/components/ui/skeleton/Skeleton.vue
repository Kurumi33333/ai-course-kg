<script setup lang="ts">
import type { HTMLAttributes } from "vue"
import { cn } from "@/lib/utils"

interface SkeletonProps {
  class?: HTMLAttributes["class"]
}

const props = defineProps<SkeletonProps>()
</script>

<template>
  <div
    data-slot="skeleton"
    :class="cn('skeleton-shimmer rounded-md select-none', props.class)"
    aria-hidden="true"
  />
</template>

<style scoped>
.skeleton-shimmer {
  position: relative;
  overflow: hidden;
  background-color: var(--kg-skeleton-surface);
  transform: translateZ(0);
}

.skeleton-shimmer::after {
  position: absolute;
  inset: 0;
  transform: translate3d(-100%, 0, 0);
  background-image: linear-gradient(
    90deg,
    rgba(255, 255, 255, 0) 0%,
    var(--kg-skeleton-highlight) 50%,
    rgba(255, 255, 255, 0) 100%
  );
  animation: skeleton-shimmer-wave var(--motion-duration-pulse) var(--motion-ease-linear) infinite;
  content: '';
  will-change: transform;
}

@media (prefers-reduced-motion: reduce) {
  .skeleton-shimmer::after {
    animation: none;
    will-change: auto;
  }
}

@keyframes skeleton-shimmer-wave {
  100% {
    transform: translate3d(100%, 0, 0);
  }
}
</style>
