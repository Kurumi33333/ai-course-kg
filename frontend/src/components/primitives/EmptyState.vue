<script setup lang="ts">
defineProps<{ title: string; description?: string }>()
</script>

<template>
  <div
    class="empty-state rounded-[var(--kg-radius-xl)] border border-dashed border-[var(--kg-border)] bg-[var(--kg-empty-surface)] p-8 text-center"
    role="status"
    aria-live="polite"
  >
    <p class="text-base font-semibold">
      {{ title }}
    </p>
    <p
      v-if="description"
      class="mt-2 text-sm text-[var(--kg-muted-foreground)]"
    >
      {{ description }}
    </p>
    <div
      v-if="$slots.default"
      class="empty-state-actions"
    >
      <slot />
    </div>
  </div>
</template>
