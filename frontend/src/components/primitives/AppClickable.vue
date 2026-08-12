<script setup lang="ts">
import { useAttrs } from 'vue'
import { vSmoothCorner } from '../../directives/smoothCorner'
import Pressable from '../motion/Pressable.vue'

defineOptions({ inheritAttrs: false })
defineProps<{ label?: string; expanded?: boolean; mode?: 'button' | 'card' | 'iconButton' }>()
const attrs = useAttrs()
</script>

<template>
  <Pressable
    class="w-full"
    :mode="mode || 'button'"
  >
    <button
      v-smooth-corner
      v-bind="attrs"
      type="button"
      :aria-label="label"
      :aria-expanded="expanded"
    >
      <slot />
    </button>
  </Pressable>
</template>
