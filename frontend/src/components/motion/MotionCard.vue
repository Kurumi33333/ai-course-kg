<script setup lang="ts">
import { motion } from 'motion-v'
import { useReducedMotion } from '../../composables/useReducedMotion'
import { motionTokens } from '../../design/motion'

const reducedMotion = useReducedMotion()
</script>

<template>
  <motion.div
    :layout="!reducedMotion"
    :while-hover="reducedMotion ? {} : motionTokens.hover.card"
    :transition="motionTokens.spring.gentle"
  >
    <slot />
  </motion.div>
</template>
