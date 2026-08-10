<script setup lang="ts">
import { RouterLink, type RouteLocationRaw } from 'vue-router'
import Pressable from '../motion/Pressable.vue'
import Button from '../ui/button/Button.vue'
import AppIcon from './AppIcon.vue'

defineProps<{
  to: RouteLocationRaw
  label: string
  icon: string
}>()
</script>

<template>
  <Pressable mode="button">
    <RouterLink
      class="app-action-link"
      :to="to"
      :aria-label="label"
    >
      <Button
        class="min-w-[var(--kg-hero-action-min-width)]"
        as="span"
        size="lg"
      >
        <AppIcon
          :name="icon"
          :size="18"
        />
        <slot />
      </Button>
    </RouterLink>
  </Pressable>
</template>
