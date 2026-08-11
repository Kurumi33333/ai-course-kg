<script setup lang="ts">
import { computed } from 'vue'
import { Button, type ButtonVariants } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import Pressable from '../motion/Pressable.vue'
import AppIcon from './AppIcon.vue'

const props = defineProps<{
  type?: 'button' | 'submit'
  disabled?: boolean
  loading?: boolean
  variant?: 'primary' | 'secondary' | 'secondary-outline' | 'ghost' | 'danger' | 'primary-outline' | 'success-outline' | 'danger-outline'
  size?: 'sm' | 'md' | 'lg' | 'wide' | 'hero' | 'icon' | 'block'
  icon?: string
  label?: string
  expanded?: boolean
  pressed?: boolean
}>()

const variant = computed<ButtonVariants['variant']>(() => {
  if (props.variant === 'danger') return 'destructive'
  if (props.variant === 'secondary-outline' || props.variant === 'primary-outline' || props.variant === 'success-outline' || props.variant === 'danger-outline') return 'outline'
  if (props.variant === 'ghost') return 'ghost'
  if (props.variant === 'secondary') return 'secondary'
  return 'default'
})

const size = computed<ButtonVariants['size']>(() => {
  if (props.size === 'sm') return 'sm'
  if (props.size === 'lg' || props.size === 'wide' || props.size === 'hero' || props.size === 'block') return 'lg'
  if (props.size === 'icon') return 'icon'
  return 'default'
})
</script>

<template>
  <Pressable
    :class="props.size === 'block' && 'w-full'"
    :disabled="disabled || loading"
    :mode="props.size === 'icon' ? 'iconButton' : 'button'"
  >
    <Button
      class="app-button"
      :class="[
        props.size === 'block' && 'w-full',
        (props.size === 'wide' || props.size === 'hero') && 'min-w-[var(--kg-hero-action-min-width)]',
      ]"
      :type="type"
      :disabled="disabled || loading"
      :variant="variant"
      :size="size"
      :aria-label="label"
      :aria-expanded="expanded"
      :aria-pressed="pressed === undefined ? undefined : String(pressed)"
      :aria-busy="loading ? 'true' : undefined"
    >
      <AppIcon
        v-if="icon"
        :name="icon"
        data-icon="inline-start"
      />
      <Spinner
        v-if="loading"
        data-icon="inline-start"
      />
      <slot />
    </Button>
  </Pressable>
</template>
