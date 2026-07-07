<script setup lang="ts">
defineProps<{ title: string; description?: string }>()
</script>

<template>
  <header class="mb-6 flex flex-wrap items-center justify-between gap-4">
    <div>
      <h1 class="text-[28px] font-bold leading-9 tracking-normal">{{ title }}</h1>
      <p v-if="description" class="mt-1 text-sm text-[var(--kg-muted-foreground)]">{{ description }}</p>
    </div>
    <div class="flex items-center gap-3">
      <slot />
    </div>
  </header>
</template>
