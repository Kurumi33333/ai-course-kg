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
  background: linear-gradient(
    90deg,
    hsl(var(--muted) / 0.8) 0%,
    hsl(var(--muted-foreground) / 0.18) 50%,
    hsl(var(--muted) / 0.8) 100%
  );
  background-size: 200% 100%;
  animation: skeleton-wave 1.5s cubic-bezier(0.4, 0, 0.2, 1) infinite;
}

@keyframes skeleton-wave {
  0% {
    background-position: 200% 0;
  }
  100% {
    background-position: -200% 0;
  }
}
</style>
