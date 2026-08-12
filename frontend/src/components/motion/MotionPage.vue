<script setup lang="ts">
import { motion } from 'motion-v'
import { computed } from 'vue'
import { useReducedMotion } from '../../composables/useReducedMotion'
import { motionTokens } from '../../design/motion'

const reducedMotion = useReducedMotion()
const transition = computed(() => reducedMotion.value
  ? { duration: motionTokens.duration.fast, ease: motionTokens.easing.standard }
  : motionTokens.spring.float)
const initial = computed(() => reducedMotion.value
  ? motionTokens.page.enter.reducedFrom
  : motionTokens.page.enter.from)
const animate = computed(() => reducedMotion.value
  ? motionTokens.page.enter.reducedTo
  : motionTokens.page.enter.to)
</script>

<template>
  <motion.div
    :initial="initial"
    :animate="animate"
    :transition="transition"
  >
    <slot />
  </motion.div>
</template>
