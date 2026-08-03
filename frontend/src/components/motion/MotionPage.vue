<script setup lang="ts">
import { motion } from 'motion-v'
import { computed } from 'vue'
import { useReducedMotion } from '../../composables/useReducedMotion'
import { motionTokens } from '../../design/motion'

const reducedMotion = useReducedMotion()
const transition = computed(() => reducedMotion.value
  ? { duration: motionTokens.duration.fast, ease: motionTokens.easing.standard }
  : { duration: motionTokens.duration.normal, ease: motionTokens.easing.standard })
</script>

<template>
  <motion.main
    :initial="reducedMotion ? { opacity: 0 } : { opacity: 0, y: motionTokens.distance.pageEnter }"
    :animate="reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }"
    :transition="transition"
  >
    <slot />
  </motion.main>
</template>
