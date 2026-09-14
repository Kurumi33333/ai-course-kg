<script setup lang="ts">
import { motion } from 'motion-v'
import { RouterLink, type RouteLocationRaw } from 'vue-router'
import { useReducedMotion } from '../../composables/useReducedMotion'
import { vSmoothCorner } from '../../directives/smoothCorner'
import { motionTokens } from '../../design/motion'

defineProps<{
  to: RouteLocationRaw
  label?: string
}>()

const reducedMotion = useReducedMotion()
</script>

<template>
  <motion.div
    v-smooth-corner
    class="app-card-link-shell"
    :while-hover="reducedMotion ? {} : motionTokens.hover.card"
    :while-tap="reducedMotion ? {} : motionTokens.press.card"
    :transition="motionTokens.spring.gentle"
  >
    <RouterLink
      v-smooth-corner
      class="app-card-link"
      data-slot="app-card-link"
      :to="to"
      :aria-label="label"
    >
      <slot />
    </RouterLink>
  </motion.div>
</template>
