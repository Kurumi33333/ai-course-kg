<script setup lang="ts">
import { motion } from 'motion-v'
import { motionTokens } from '../../design/motion'
</script>

<template>
  <motion.div layout :whileHover="{ y: -2 }" :transition="motionTokens.spring.gentle">
    <slot />
  </motion.div>
</template>
