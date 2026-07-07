<script setup lang="ts">
import { motion } from 'motion-v'
import { motionTokens } from '../../design/motion'
</script>

<template>
  <motion.div layout :initial="{ opacity: 0, y: 8 }" :animate="{ opacity: 1, y: 0 }" :exit="{ opacity: 0, y: -8 }" :transition="motionTokens.spring.smooth">
    <slot />
  </motion.div>
</template>
