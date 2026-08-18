<script setup lang="ts">
import { motion } from 'motion-v'
import { computed, type HTMLAttributes } from 'vue'
import { motionTokens } from '../../design/motion'
import { cn } from '../../lib/utils'

const props = defineProps<{
  class?: HTMLAttributes['class']
}>()

const transition = computed(() => ({
  duration: motionTokens.duration.fast,
  ease: motionTokens.easing.standard,
}))
const initial = computed(() => motionTokens.page.enter.from)
const animate = computed(() => motionTokens.page.enter.to)
</script>

<template>
  <motion.div
    :class="cn('w-full flex-1 flex flex-col', props.class)"
    :initial="initial"
    :animate="animate"
    :transition="transition"
  >
    <slot />
  </motion.div>
</template>
