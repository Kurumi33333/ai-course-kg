<script setup lang="ts">
import { RouterLink, type RouteLocationRaw } from 'vue-router'
import Pressable from '../motion/Pressable.vue'
import AppIcon from './AppIcon.vue'

defineProps<{
  to: RouteLocationRaw
  label: string
}>()
</script>

<template>
  <Pressable mode="button">
    <RouterLink
      class="app-text-link"
      :to="to"
      :aria-label="label"
    >
      <slot />
      <AppIcon
        name="next"
        :size="14"
      />
    </RouterLink>
  </Pressable>
</template>
