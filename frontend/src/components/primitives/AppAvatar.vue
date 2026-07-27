<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ name: string }>()
const initial = computed(() => props.name.trim().slice(0, 1).toUpperCase() || '?')
</script>

<template>
  <strong
    class="app-avatar"
    aria-hidden="true"
  >{{ initial }}</strong>
</template>
