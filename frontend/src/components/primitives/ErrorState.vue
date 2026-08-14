<script setup lang="ts">
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import AppButton from './AppButton.vue'
import AppIcon from './AppIcon.vue'

withDefaults(defineProps<{
  message: string
  showRetry?: boolean
  retryLabel?: string
}>(), {
  showRetry: false,
  retryLabel: '重试',
})

defineEmits<{ retry: [] }>()
</script>

<template>
  <Alert
    class="error-state"
    variant="destructive"
  >
    <AppIcon name="close" />
    <AlertTitle>操作失败</AlertTitle>
    <AlertDescription class="error-state-description flex flex-wrap items-center gap-3">
      <span class="error-state-message">{{ message }}</span>
      <span class="error-state-actions">
        <AppButton
          v-if="showRetry || $slots.retry"
          size="sm"
          variant="danger-outline"
          @click="$emit('retry')"
        >
          <slot name="retry">
            {{ retryLabel }}
          </slot>
        </AppButton>
        <slot name="actions" />
      </span>
    </AlertDescription>
  </Alert>
</template>
