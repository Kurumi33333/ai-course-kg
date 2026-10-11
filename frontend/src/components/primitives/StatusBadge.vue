<script setup lang="ts">
import { computed } from 'vue'
import { Badge } from '@/components/ui/badge'

const props = defineProps<{
  value: string
  tone: 'success' | 'warning' | 'danger' | 'info' | 'muted'
}>()

const variant = computed(() => {
  if (props.tone === 'danger') return 'destructive'
  if (props.tone === 'muted') return 'secondary'
  return props.tone
})
</script>

<template>
  <Badge
    :variant="variant"
    data-slot="status-badge"
    :data-tone="props.tone"
  >
    {{ props.value }}
  </Badge>
</template>
