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
    :class="cn('skeleton-shimmer rounded-md', props.class)"
  />
</template>

<style scoped>
.skeleton-shimmer {
  position: relative;
  overflow: hidden;
  background-color: var(--muted);
}

.skeleton-shimmer::after {
  position: absolute;
  inset: 0;
  transform: translateX(-100%);
  background-image: linear-gradient(
    90deg,
    rgba(255, 255, 255, 0) 0,
    rgba(255, 255, 255, 0.08) 30%,
    rgba(255, 255, 255, 0.18) 50%,
    rgba(255, 255, 255, 0) 80%
  );
  animation: skeleton-shimmer-wave 1.6s cubic-bezier(0.4, 0, 0.2, 1) infinite;
  content: '';
}

:root:not(.dark) .skeleton-shimmer {
  background-color: #e2e8f0;
}

:root:not(.dark) .skeleton-shimmer::after {
  background-image: linear-gradient(
    90deg,
    rgba(255, 255, 255, 0) 0,
    rgba(255, 255, 255, 0.65) 30%,
    rgba(255, 255, 255, 0.9) 50%,
    rgba(255, 255, 255, 0) 80%
  );
}

.dark .skeleton-shimmer {
  background-color: #27272a;
}

.dark .skeleton-shimmer::after {
  background-image: linear-gradient(
    90deg,
    rgba(255, 255, 255, 0) 0,
    rgba(255, 255, 255, 0.07) 30%,
    rgba(255, 255, 255, 0.16) 50%,
    rgba(255, 255, 255, 0) 80%
  );
}

@keyframes skeleton-shimmer-wave {
  100% {
    transform: translateX(100%);
  }
}
</style>
