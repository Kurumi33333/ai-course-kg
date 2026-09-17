<script setup lang="ts">
import {
  IconCheck,
  IconShieldCheck,
  IconUsers,
} from '@tabler/icons-vue'
import { vSmoothCorner } from '../../directives/smoothCorner'

defineProps<{
  total: number
  adminCount: number
  activeCount: number
}>()
</script>

<template>
  <div class="users-summary-strip w-full grid grid-cols-1 sm:grid-cols-3 gap-4">
    <div
      v-smooth-corner
      class="workspace-section flex items-center gap-3.5 transition-all hover:border-border hover:shadow-xs"
    >
      <div class="flex size-8 items-center justify-center rounded-[var(--kg-apple-radius-control)] bg-muted text-muted-foreground shrink-0">
        <IconUsers class="size-5" />
      </div>
      <div class="min-w-0">
        <span class="text-xs text-muted-foreground font-medium block">全部账号</span>
        <strong class="text-2xl font-bold font-mono tracking-tight text-foreground">{{ total }}</strong>
      </div>
    </div>

    <div
      v-smooth-corner
      class="workspace-section flex items-center gap-3.5 transition-all hover:border-border hover:shadow-xs"
    >
      <div class="flex size-8 items-center justify-center rounded-[var(--kg-apple-radius-control)] bg-muted text-muted-foreground shrink-0">
        <IconShieldCheck class="size-5" />
      </div>
      <div class="min-w-0">
        <span class="text-xs text-muted-foreground font-medium block">本页管理员</span>
        <strong class="text-2xl font-bold font-mono tracking-tight text-foreground">{{ adminCount }}</strong>
      </div>
    </div>

    <div
      v-smooth-corner
      class="workspace-section flex items-center gap-3.5 transition-all hover:border-border hover:shadow-xs"
    >
      <div class="flex size-8 items-center justify-center rounded-[var(--kg-apple-radius-control)] bg-muted text-muted-foreground shrink-0">
        <IconCheck class="size-5" />
      </div>
      <div class="min-w-0">
        <span class="text-xs text-muted-foreground font-medium block">本页启用</span>
        <strong class="text-2xl font-bold font-mono tracking-tight text-foreground">{{ activeCount }}</strong>
      </div>
    </div>
  </div>
</template>
