<script setup lang="ts">
/*
 * 一个满屏场景的外壳：outer 负责底色与转场时的圆角/位移，inner 做反向位移，
 * backdrop 插槽放 WebGL 背景，默认插槽是内容。转场由 useLandingScenes 驱动。
 */
defineProps<{
  tone: 'ink' | 'paper'
  label: string
}>()
</script>

<template>
  <section
    class="landing-scene"
    :data-tone="tone"
    :aria-label="label"
  >
    <div class="landing-scene-outer">
      <div class="landing-scene-inner">
        <slot name="backdrop" />
        <div class="landing-scene-body">
          <slot />
        </div>
      </div>
    </div>
  </section>
</template>
