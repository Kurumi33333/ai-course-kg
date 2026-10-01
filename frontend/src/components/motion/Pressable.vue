<script setup lang="ts">
import { motion } from 'motion-v'
import { useReducedMotion } from '../../composables/useReducedMotion'
import { motionTokens } from '../../design/motion'

defineProps<{ disabled?: boolean; mode?: 'button' | 'card' | 'iconButton' }>()
const reducedMotion = useReducedMotion()
</script>

<template>
  <motion.div
    class="inline-flex items-center justify-center align-middle aria-disabled:pointer-events-none"
    :disabled="disabled ? '' : undefined"
    :aria-disabled="disabled ? 'true' : undefined"
    :while-tap="disabled || reducedMotion ? {} : motionTokens.press[mode ?? 'button']"
    :transition="reducedMotion ? { duration: 0 } : motionTokens.spring.buttonPress"
  >
    <slot />
  </motion.div>
</template>
