<script setup lang="ts">
import { motion } from 'motion-v'
import { motionTokens } from '../../design/motion'
</script>

<template>
  <motion.main
    :initial="{ opacity: 0, y: 12 }"
    :animate="{ opacity: 1, y: 0 }"
    :transition="motionTokens.spring.smooth"
  >
    <slot />
  </motion.main>
</template>
