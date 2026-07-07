<script setup lang="ts">
import Pressable from '../motion/Pressable.vue'

defineProps<{ active?: boolean }>()
</script>

<template>
  <Pressable>
    <button
      type="button"
      class="pb-4 text-sm font-bold"
      :class="active ? 'border-b-2 border-[var(--kg-primary)] text-[var(--kg-primary)]' : 'text-[var(--kg-muted-foreground)]'"
    >
      <slot />
    </button>
  </Pressable>
</template>
