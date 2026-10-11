<script setup lang="ts">
import AppButton from './AppButton.vue'
import type { AppIconName } from '../icons/app-icon-map'

defineProps<{
  icon: AppIconName
  label: string
  disabled?: boolean
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'primary-outline' | 'success-outline' | 'danger-outline'
}>()
</script>

<template>
  <AppButton
    :icon="icon"
    :label="label"
    :disabled="disabled"
    :variant="variant ?? 'secondary'"
    size="icon"
  />
</template>
