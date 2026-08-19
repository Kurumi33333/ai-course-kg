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
  background-color: var(--muted);
  transform: translateZ(0);
}

.skeleton-shimmer::after {
  position: absolute;
  inset: 0;
  transform: translate3d(-100%, 0, 0);
  background-image: linear-gradient(
    90deg,
    rgba(255, 255, 255, 0) 0%,
    rgba(255, 255, 255, 0.45) 50%,
    rgba(255, 255, 255, 0) 100%
  );
  animation: skeleton-shimmer-wave 1.5s cubic-bezier(0.4, 0, 0.2, 1) infinite;
  content: '';
  will-change: transform;
}

:root:not(.dark) .skeleton-shimmer {
  background-color: #f1f5f9;
}

:root:not(.dark) .skeleton-shimmer::after {
  background-image: linear-gradient(
    90deg,
    rgba(255, 255, 255, 0) 0%,
    rgba(255, 255, 255, 0.75) 50%,
    rgba(255, 255, 255, 0) 100%
  );
}

.dark .skeleton-shimmer {
  background-color: #27272a;
}

.dark .skeleton-shimmer::after {
  background-image: linear-gradient(
    90deg,
    rgba(255, 255, 255, 0) 0%,
    rgba(255, 255, 255, 0.12) 50%,
    rgba(255, 255, 255, 0) 100%
  );
}

@keyframes skeleton-shimmer-wave {
  100% {
    transform: translate3d(100%, 0, 0);
  }
}
</style>
