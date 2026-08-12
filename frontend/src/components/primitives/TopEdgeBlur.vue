<script setup lang="ts">
defineProps<{ active: boolean }>()
</script>

<template>
  <div
    class="top-edge-blur"
    data-material="progressive-glass"
    :data-active="active"
    aria-hidden="true"
  >
    <span class="top-edge-blur-layer" />
  </div>
</template>
