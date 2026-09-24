<script setup lang="ts">
import { RouterLink, type RouteLocationRaw } from 'vue-router'
import AppIcon from './AppIcon.vue'

defineProps<{
  to: RouteLocationRaw
  label: string
}>()
</script>

<template>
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
</template>
