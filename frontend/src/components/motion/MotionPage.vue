<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { cn } from '../../lib/utils'

const props = defineProps<{
  class?: HTMLAttributes['class']
}>()

</script>

<template>
  <div :class="cn('motion-page w-full flex-1 flex flex-col min-w-0', props.class)">
    <slot />
  </div>
</template>

