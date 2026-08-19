<script setup lang="ts">
import { Spinner } from '@/components/ui/spinner'
import { vSmoothCorner } from '@/directives/smoothCorner'

defineProps<{ label?: string }>()
</script>

<template>
  <div
    v-smooth-corner
    class="w-full min-h-[260px] flex flex-col items-center justify-center gap-3 rounded-2xl border border-border/80 bg-card p-12 text-sm text-muted-foreground shadow-xs"
  >
    <Spinner class="size-6 text-foreground" />
    <span>{{ label ?? '加载中...' }}</span>
  </div>
</template>
