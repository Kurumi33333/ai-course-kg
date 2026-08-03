<script setup lang="ts">
defineProps<{ message: string }>()
</script>

<template>
  <div
    class="error-state rounded-[var(--kg-radius-lg)] border p-4 text-sm"
    role="alert"
    aria-live="assertive"
  >
    {{ message }}
  </div>
</template>
