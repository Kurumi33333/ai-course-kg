<script setup lang="ts">
import type { CSSProperties } from 'vue'
import { edgeBlurDesign } from '../../design/tokens'

defineProps<{ active: boolean }>()

function filterStyle(strength: number) {
  return { '--top-edge-blur-strength': `${strength}px` } as CSSProperties
}
</script>

<template>
  <div
    class="top-edge-blur pointer-events-none sticky top-0 z-30 h-0 transition-opacity duration-(--motion-duration-quick) ease-[var(--motion-ease-out)]"
    data-material="page-edge"
    :data-active="active"
    :class="active ? 'opacity-100' : 'opacity-0'"
    aria-hidden="true"
  >
    <div class="top-edge-blur-layer">
      <span
        v-for="strength in edgeBlurDesign.blurStrengthsPx"
        :key="strength"
        class="top-edge-blur-filter"
        :style="filterStyle(strength)"
      />
    </div>
  </div>
</template>
