<script setup lang="ts">
import Pressable from '../motion/Pressable.vue'
import Button from '../ui/button/Button.vue'
import AppIcon from './AppIcon.vue'

defineProps<{
  type?: 'button' | 'submit'
  disabled?: boolean
  loading?: boolean
  variant?: 'primary' | 'secondary' | 'secondary-outline' | 'ghost' | 'danger' | 'primary-outline' | 'success-outline' | 'danger-outline'
  size?: 'sm' | 'md' | 'lg' | 'wide' | 'hero' | 'icon' | 'block'
  icon?: string
  label?: string
  expanded?: boolean
}>()
</script>

<template>
  <Pressable
    :class="{ 'w-full': size === 'block' }"
    :disabled="disabled || loading"
    :mode="size === 'icon' ? 'iconButton' : 'button'"
  >
    <Button
      :type="type"
      :disabled="disabled || loading"
      :variant="variant"
      :size="size"
      :aria-label="label"
      :aria-expanded="expanded"
    >
      <AppIcon
        v-if="icon"
        :name="icon"
        :size="size === 'sm' ? 16 : 18"
      />
      <span
        v-if="loading"
        class="h-3.5 w-3.5 rounded-full border-2 border-current border-t-transparent"
      />
      <slot />
    </Button>
  </Pressable>
</template>
