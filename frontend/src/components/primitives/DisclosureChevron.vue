<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { computed } from 'vue'
import { IconChevronRight } from '@tabler/icons-vue'
import { motion } from 'motion-v'
import { useReducedMotion } from '@/composables/useReducedMotion'
import { motionTokens } from '@/design/motion'

const props = defineProps<{
  expanded: boolean
  class?: HTMLAttributes['class']
}>()

const reducedMotion = useReducedMotion()
const target = computed(() => ({ rotate: props.expanded ? 90 : 0 }))
const transition = computed(() => reducedMotion.value
  ? { duration: 0 }
  : { duration: motionTokens.duration.quick, ease: motionTokens.easing.out })
</script>

<template>
  <motion.span
    :initial="false"
    :animate="target"
    :transition="transition"
    :class="['inline-flex items-center justify-center', props.class]"
    aria-hidden="true"
  >
    <IconChevronRight class="size-full" />
  </motion.span>
</template>
