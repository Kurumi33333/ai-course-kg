<script setup lang="ts">
import { motion } from 'motion-v'
import { motionTokens } from '../../design/motion'

defineProps<{ disabled?: boolean; mode?: 'button' | 'card' | 'iconButton' }>()
</script>

<template>
  <motion.div
    class="inline-flex"
    :whileTap="disabled ? {} : motionTokens.press[mode ?? 'button']"
    :transition="motionTokens.spring.buttonPress"
  >
    <slot />
  </motion.div>
</template>
