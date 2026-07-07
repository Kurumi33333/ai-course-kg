<script setup lang="ts">
import Pressable from '../motion/Pressable.vue'
import Button from '../ui/button/Button.vue'
import SolarIcon from './SolarIcon.vue'

defineProps<{
  type?: 'button' | 'submit'
  disabled?: boolean
  loading?: boolean
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  size?: 'sm' | 'md' | 'lg' | 'icon'
  icon?: InstanceType<typeof SolarIcon>['$props']['name']
}>()
</script>

<template>
  <Pressable :disabled="disabled || loading" :mode="size === 'icon' ? 'iconButton' : 'button'">
    <Button :type="type" :disabled="disabled || loading" :variant="variant" :size="size">
      <SolarIcon v-if="icon" :name="icon" :size="size === 'sm' ? 16 : 18" />
      <span v-if="loading" class="h-3.5 w-3.5 rounded-full border-2 border-current border-t-transparent" />
      <slot />
    </Button>
  </Pressable>
</template>
