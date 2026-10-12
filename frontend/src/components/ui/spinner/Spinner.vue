<script setup lang="ts">
import type { HTMLAttributes } from "vue"
import { LoaderCircle } from "@/components/icons/lucide-motion-adapter"
import { useReducedMotion } from "@/design/useReducedMotion"
import { cn } from "@/lib/utils"

const props = defineProps<{
  class?: HTMLAttributes["class"]
}>()

const prefersReducedMotion = useReducedMotion()
</script>

<template>
  <LoaderCircle
    aria-hidden="true"
    :animate="!prefersReducedMotion"
    :animate-on-hover="false"
    :class="cn('size-4', props.class)"
  />
</template>
