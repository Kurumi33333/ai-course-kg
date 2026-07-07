<script setup lang="ts">
defineProps<{ label?: string }>()
</script>

<template>
  <div class="flex items-center gap-3 rounded-[var(--kg-radius-lg)] bg-white/70 p-4 text-sm text-[var(--kg-muted-foreground)]">
    <span class="h-4 w-4 rounded-full border-2 border-[var(--kg-primary)] border-t-transparent" />
    {{ label ?? '加载中' }}
  </div>
</template>
