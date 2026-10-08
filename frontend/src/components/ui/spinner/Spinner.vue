<script setup lang="ts">
import type { HTMLAttributes } from "vue"
import { Loader2Icon } from "@lucide/vue"
import { useReducedMotion } from "@/composables/useReducedMotion"
import { cn } from "@/lib/utils"

const props = defineProps<{
  class?: HTMLAttributes["class"]
}>()

const prefersReducedMotion = useReducedMotion()
</script>

<template>
  <Loader2Icon
    role="status"
    aria-label="Loading"
    :animate="!prefersReducedMotion"
    :animate-on-hover="false"
    :class="cn('size-4', props.class)"
  />
</template>
