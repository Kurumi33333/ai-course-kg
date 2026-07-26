<script setup lang="ts">
import { motion } from 'motion-v'
import { computed } from 'vue'
import { useReducedMotion } from '../../composables/useReducedMotion'
import { motionTokens } from '../../design/motion'

const reducedMotion = useReducedMotion()
const initial = computed(() => reducedMotion.value ? { opacity: 0 } : { opacity: 0, y: 8 })
const animate = computed(() => reducedMotion.value ? { opacity: 1 } : { opacity: 1, y: 0 })
const exit = computed(() => reducedMotion.value ? { opacity: 0 } : { opacity: 0, y: -8 })
const transition = computed(() => reducedMotion.value
  ? { duration: motionTokens.duration.fast, ease: motionTokens.easing.standard }
  : motionTokens.spring.smooth)
</script>

<template>
  <motion.div :layout="!reducedMotion" :initial="initial" :animate="animate" :exit="exit" :transition="transition">
    <slot />
  </motion.div>
</template>
