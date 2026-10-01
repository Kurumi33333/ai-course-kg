<script setup lang="ts">
import { computed, useAttrs, useId, type CSSProperties } from 'vue'
import { useTheme } from '../../composables/useTheme'
import PaperTexture from './PaperTexture.vue'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<{
  contentClass?: string
  paperTone?: 'overview' | 'task'
  paperInDark?: boolean
  clipContent?: boolean
}>(), {
  contentClass: '',
  paperTone: undefined,
  clipContent: true,
})

const attrs = useAttrs()
const theme = props.paperTone ? useTheme() : null
const paperActive = computed(() => props.paperTone !== undefined && (props.paperInDark || !theme?.isDark.value))
const paperTone = computed(() => props.paperTone ?? 'overview')
const paperSeed = computed(() => paperTone.value === 'overview' ? 147 : 53)
const paperClipId = `dashboard-paper-edge-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`

const paperEdgePaths = {
  overview: 'M 0.045 0.026 C 0.13 0.015 0.21 0.032 0.31 0.021 C 0.43 0.009 0.52 0.035 0.64 0.019 C 0.77 0.003 0.86 0.034 0.956 0.021 C 0.98 0.016 0.985 0.043 0.978 0.08 C 0.967 0.18 0.992 0.27 0.981 0.38 C 0.97 0.51 0.995 0.62 0.981 0.73 C 0.975 0.84 0.991 0.914 0.965 0.964 C 0.935 0.984 0.84 0.967 0.735 0.982 C 0.622 0.997 0.505 0.976 0.391 0.99 C 0.278 1 0.169 0.973 0.061 0.985 C 0.031 0.988 0.018 0.963 0.023 0.927 C 0.009 0.82 0.031 0.708 0.018 0.599 C 0.006 0.493 0.032 0.38 0.018 0.268 C 0.006 0.16 0.031 0.086 0.023 0.053 C 0.02 0.035 0.027 0.026 0.045 0.026 Z',
  task: 'M 0.034 0.021 C 0.12 0.031 0.21 0.009 0.3 0.025 C 0.41 0.041 0.51 0.013 0.625 0.024 C 0.75 0.037 0.86 0.012 0.965 0.027 C 0.984 0.03 0.976 0.054 0.982 0.09 C 0.997 0.19 0.973 0.29 0.988 0.405 C 1 0.52 0.974 0.616 0.987 0.735 C 0.997 0.846 0.97 0.912 0.961 0.963 C 0.956 0.988 0.925 0.974 0.88 0.983 C 0.77 1 0.672 0.972 0.56 0.989 C 0.44 1 0.337 0.977 0.221 0.99 C 0.12 1 0.065 0.973 0.039 0.978 C 0.014 0.981 0.026 0.95 0.019 0.914 C 0.003 0.81 0.03 0.71 0.016 0.595 C 0.004 0.49 0.03 0.381 0.015 0.27 C 0.003 0.164 0.031 0.089 0.021 0.055 C 0.015 0.034 0.021 0.022 0.034 0.021 Z',
} as const

const cardAttrs = computed(() => {
  const result = { ...attrs }
  delete result.class
  delete result.style
  return result
})

const cardClass = computed(() => [
  'dashboard-glass-card',
  paperActive.value && 'dashboard-glass-card--paper',
  attrs.class,
])
const cardStyle = computed(() => attrs.style as Partial<CSSProperties> | undefined)
const paperClipStyle = computed<CSSProperties | undefined>(() => paperActive.value
  ? { clipPath: `url(#${paperClipId})` }
  : undefined)
</script>

<template>
  <div
    v-bind="cardAttrs"
    :class="cardClass"
    :style="cardStyle"
    :data-paper-tone="paperActive ? paperTone : undefined"
  >
    <svg
      v-if="paperActive"
      class="dashboard-paper-card__clip-defs"
      width="0"
      height="0"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <clipPath
          :id="paperClipId"
          clipPathUnits="objectBoundingBox"
        >
          <path :d="paperEdgePaths[paperTone]" />
        </clipPath>
      </defs>
    </svg>

    <PaperTexture
      v-if="paperActive"
      :key="theme?.isDark.value ? 'dark' : 'light'"
      :tone="paperTone"
      :seed="paperSeed"
      :clip-path="paperClipStyle?.clipPath"
    />

    <div
      class="dashboard-glass-card__content"
      :class="props.contentClass"
      :style="props.clipContent ? paperClipStyle : undefined"
    >
      <slot />
    </div>

    <span
      v-if="paperActive"
      class="dashboard-paper-tape"
      aria-hidden="true"
    />
  </div>
</template>
