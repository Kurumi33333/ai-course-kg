<script setup lang="ts">
import GhostFibers from '@/components/vuebits/GhostFibers.vue'
import GradientWaves from '@/components/vuebits/GradientWaves.vue'
import WebThreads from '@/components/vuebits/WebThreads.vue'
import { useReducedMotion } from '@/design/useReducedMotion'

/*
 * 深色段落的 WebGL 背景，按叙事分三种：
 *   fibers  — 首屏。散乱的纤维：还没整理的资料。
 *   threads — 审核演示。丝线汇聚：确认过的知识点连成关系。
 *   waves   — 收尾。平静的波面：整理完成。
 *
 * 着色器读数值 uniform，不能用 CSS 变量；以下色值与 tokens 里的
 * --landing-ink-* 人工同步。每个组件自带离屏暂停与上下文释放。
 * 只做装饰：aria-hidden，不接收指针。
 */
defineProps<{ variant: 'fibers' | 'threads' | 'waves' }>()

const INK_FIELD = '#0d131b'
const FIBER = '#7793b3'
const FIBER_GLOW = '#2c3d52'
const THREAD_LIGHT = '#dceaf8'
const THREAD_MID = '#7793b3'
const CREST = '#9fb8d4'

const reducedMotion = useReducedMotion()
</script>

<template>
  <div
    class="landing-shader-field"
    aria-hidden="true"
  >
    <GhostFibers
      v-if="variant === 'fibers'"
      :line-color="FIBER"
      :glow-color="FIBER_GLOW"
      :layers="3"
      :brightness="1.05"
      :glow-intensity="0.85"
      :vignette="1.05"
      :line-sharpness="20"
      :grain="0.025"
      :speed="0.6"
      :dpr="1"
      :fps="40"
      :paused="reducedMotion"
    />
    <!-- 丝线强度只调 brightness；压 opacity 会与预乘 alpha 失配、整块发白。 -->
    <WebThreads
      v-else-if="variant === 'threads'"
      :color1="THREAD_LIGHT"
      :color2="THREAD_MID"
      color3="#ffffff"
      :thread-count="5"
      :brightness="0.42"
      :speed="reducedMotion ? 0 : 0.18"
      :spread="0.3"
      :grain="false"
      :mouse-interaction="false"
    />
    <GradientWaves
      v-else
      :horizon-color="INK_FIELD"
      :wave-color="THREAD_MID"
      :crest-color="CREST"
      :speed="reducedMotion ? 0 : 0.22"
      :amplitude="1.6"
      :wave-scale="1.1"
      :swell="18"
      :height="2.2"
      :fog-depth="26"
      :brightness="0.85"
      detail="medium"
      :mouse-interaction="false"
    />
  </div>
</template>
