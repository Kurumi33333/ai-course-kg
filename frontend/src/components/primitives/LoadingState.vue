<script setup lang="ts">
import { Spinner } from '@/components/ui/spinner'
import { vSmoothCorner } from '@/directives/smoothCorner'

defineProps<{ label?: string }>()
</script>

<template>
  <div
    v-smooth-corner
    class="flex items-center gap-3 rounded-[var(--kg-radius-lg)] bg-card/70 p-4 text-sm text-muted-foreground"
  >
    <Spinner />
    {{ label ?? '加载中' }}
  </div>
</template>
