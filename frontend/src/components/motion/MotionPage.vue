<script setup lang="ts">
import { ref, onMounted, type HTMLAttributes } from 'vue'
import { cn } from '../../lib/utils'

const props = defineProps<{
  class?: HTMLAttributes['class']
}>()

const visible = ref(false)
onMounted(() => {
  // requestAnimationFrame ensures the browser has painted the opacity:0 frame
  // before we flip to opacity:1, guaranteeing a visible CSS transition.
  requestAnimationFrame(() => {
    visible.value = true
  })
})
</script>

<template>
  <div
    :class="cn('motion-page w-full flex-1 flex flex-col', props.class)"
    :data-visible="visible || undefined"
  >
    <slot />
  </div>
</template>

<style scoped>
.motion-page {
  opacity: 0;
  transition: opacity 0.15s cubic-bezier(0.16, 1, 0.3, 1);
}
.motion-page[data-visible] {
  opacity: 1;
}
</style>
