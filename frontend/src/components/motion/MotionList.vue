<script setup lang="ts">
import { motion } from 'motion-v'
import { useReducedMotion } from '../../composables/useReducedMotion'

const reducedMotion = useReducedMotion()
</script>

<template>
  <motion.div :layout="!reducedMotion" class="space-y-3">
    <slot />
  </motion.div>
</template>
