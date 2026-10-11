<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, type RouteLocationRaw } from 'vue-router'
import { Button, type ButtonVariants } from '../ui/button'
import type { AppIconName } from '../icons/app-icon-map'
import AppIcon from './AppIcon.vue'

const props = withDefaults(defineProps<{
  to: RouteLocationRaw
  label: string
  icon?: AppIconName
  variant?: ButtonVariants['variant']
  size?: ButtonVariants['size']
  class?: string
}>(), {
  icon: undefined,
  variant: 'default',
  size: 'default',
  class: undefined,
})

const iconSize = computed(() => {
  if (props.size === 'sm' || props.size === 'xs') return 14
  if (props.size === 'lg' || props.size === 'xl') return 18
  return 16
})
</script>

<template>
  <RouterLink
    class="app-action-link inline-block"
    :to="to"
    :aria-label="label"
  >
    <Button
      as="span"
      :variant="variant"
      :size="size"
      :class="props.class"
    >
      <AppIcon
        v-if="icon"
        :name="icon"
        :size="iconSize"
      />
      <slot />
    </Button>
  </RouterLink>
</template>
