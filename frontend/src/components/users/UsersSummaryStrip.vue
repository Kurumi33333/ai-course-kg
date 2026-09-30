<script setup lang="ts">
import {
  IconCheck,
  IconShieldCheck,
  IconUsers,
} from '@tabler/icons-vue'

defineProps<{
  total: number
  adminCount: number
  activeCount: number
}>()
</script>

<template>
  <div class="users-summary-strip">
    <div class="users-summary-item">
      <div class="flex size-8 items-center justify-center rounded-(--kg-apple-radius-control) bg-muted text-muted-foreground shrink-0">
        <IconUsers class="size-5" />
      </div>
      <div class="min-w-0">
        <span class="text-xs text-muted-foreground font-medium block">全部账号</span>
        <strong class="text-2xl font-bold font-serif tracking-tight text-foreground">{{ total }}</strong>
      </div>
    </div>

    <div class="users-summary-item">
      <div class="flex size-8 items-center justify-center rounded-(--kg-apple-radius-control) bg-muted text-muted-foreground shrink-0">
        <IconShieldCheck class="size-5" />
      </div>
      <div class="min-w-0">
        <span class="text-xs text-muted-foreground font-medium block">本页管理员</span>
        <strong class="text-2xl font-bold font-serif tracking-tight text-foreground">{{ adminCount }}</strong>
      </div>
    </div>

    <div class="users-summary-item">
      <div class="flex size-8 items-center justify-center rounded-(--kg-apple-radius-control) bg-muted text-muted-foreground shrink-0">
        <IconCheck class="size-5" />
      </div>
      <div class="min-w-0">
        <span class="text-xs text-muted-foreground font-medium block">本页启用</span>
        <strong class="text-2xl font-bold font-serif tracking-tight text-foreground">{{ activeCount }}</strong>
      </div>
    </div>
  </div>
</template>
