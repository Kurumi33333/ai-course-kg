<script setup lang="ts">
import { Progress } from '../ui/progress'
import { vSmoothCorner } from '../../directives/smoothCorner'

defineProps<{
  pending: number
  reviewed: number
  total: number
  progress: number
  accepted: number
  rejected: number
}>()
</script>

<template>
  <section
    v-smooth-corner
    class="flex flex-col md:flex-row md:items-center justify-between gap-6 rounded-[var(--kg-apple-radius-surface)] border border-border/80 bg-card p-4 shadow-xs"
    aria-label="当前审核进度"
  >
    <div class="space-y-1 min-w-[180px]">
      <div class="text-base font-bold text-foreground">
        {{ pending }} 条待处理
      </div>
      <div class="text-xs text-muted-foreground font-mono">
        已完成 {{ reviewed }} / {{ total }} 条
      </div>
    </div>

    <div class="flex-1 max-w-md flex items-center gap-3">
      <Progress
        :model-value="progress"
        class="h-1.5 rounded-full bg-muted flex-1"
        :aria-label="`审核进度 ${progress}%`"
      />
      <span class="font-mono text-xs font-bold text-foreground shrink-0 min-w-[36px] text-right">
        {{ progress }}%
      </span>
    </div>

    <div class="flex items-center gap-2 shrink-0">
      <div class="flex items-center gap-1.5 rounded-md border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 text-xs text-emerald-600 dark:text-emerald-400 font-medium">
        <span>已通过</span>
        <strong class="font-mono font-semibold text-foreground">{{ accepted }}</strong>
      </div>
      <div class="flex items-center gap-1.5 rounded-md border border-border/60 bg-muted/50 px-2.5 py-1 text-xs text-muted-foreground font-medium">
        <span>已拒绝</span>
        <strong class="font-mono font-semibold text-foreground">{{ rejected }}</strong>
      </div>
    </div>
  </section>
</template>
