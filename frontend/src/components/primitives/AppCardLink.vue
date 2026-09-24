<script setup lang="ts">
import { RouterLink, type RouteLocationRaw } from 'vue-router'
import { vSmoothCorner } from '../../directives/smoothCorner'

defineProps<{
  to: RouteLocationRaw
  label?: string
}>()

</script>

<template>
  <div
    v-smooth-corner
    class="app-card-link-shell"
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
  </div>
</template>
