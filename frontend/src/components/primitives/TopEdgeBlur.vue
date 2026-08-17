<script setup lang="ts">
defineProps<{ active: boolean }>()
</script>

<template>
  <div
    class="top-edge-blur pointer-events-none sticky top-0 z-30 h-0 transition-opacity duration-150"
    data-material="page-edge"
    :data-active="active"
    :class="active ? 'opacity-100' : 'opacity-0'"
    aria-hidden="true"
  >
    <span class="top-edge-blur-layer block h-3 w-full bg-linear-to-b from-background/80 to-transparent backdrop-blur-xs" />
  </div>
</template>
