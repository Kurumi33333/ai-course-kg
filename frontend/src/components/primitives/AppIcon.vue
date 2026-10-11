<script setup lang="ts">
import { computed } from 'vue'
import { appIconMap, type AppIconName } from '../icons/app-icon-map'

const props = defineProps<{ name: AppIconName; size?: number }>()
const icon = computed(() => appIconMap[props.name])
</script>

<template>
  <component
    :is="icon"
    :size="size ?? 18"
    :stroke-width="2"
    aria-hidden="true"
  />
</template>
