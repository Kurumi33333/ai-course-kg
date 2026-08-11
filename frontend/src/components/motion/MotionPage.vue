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
  <motion.div
    :initial="{ opacity: 0 }"
    :animate="{ opacity: 1 }"
    :transition="transition"
  >
    <slot />
  </motion.div>
</template>
