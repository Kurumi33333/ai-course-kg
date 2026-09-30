<script setup lang="ts">
import { Spinner } from '@/components/ui/spinner'
import { vSmoothCorner } from '@/directives/smoothCorner'

defineProps<{ label?: string }>()
</script>

<template>
  <div
    v-smooth-corner
    class="workspace-section loading-state"
    role="status"
    aria-live="polite"
  >
    <Spinner class="size-6 text-foreground" />
    <span>{{ label ?? '加载中...' }}</span>
  </div>
</template>
