<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const track = ref<HTMLElement | null>(null)
const viewportHeight = ref(0)
const contentHeight = ref(0)
const scrollTop = ref(0)
const trackHeight = ref(0)
const isDragging = ref(false)
const isHovered = ref(false)

let resizeObserver: ResizeObserver | null = null
let animationFrame = 0
let dragStartY = 0
let dragStartScrollTop = 0

const maxScrollTop = computed(() => Math.max(contentHeight.value - viewportHeight.value, 0))
const isScrollable = computed(() => maxScrollTop.value > 1)
const thumbHeight = computed(() => {
  if (!isScrollable.value || trackHeight.value <= 0 || contentHeight.value <= 0) return 0

  const minimum = readCssLength('--kg-scrollbar-thumb-min-size', 40)
  return Math.min(
    trackHeight.value,
    Math.max(minimum, (trackHeight.value * viewportHeight.value) / contentHeight.value),
  )
})
const maxThumbTop = computed(() => Math.max(trackHeight.value - thumbHeight.value, 0))
const thumbTop = computed(() => {
  if (!isScrollable.value || maxScrollTop.value <= 0 || maxThumbTop.value <= 0) return 0
  return (scrollTop.value / maxScrollTop.value) * maxThumbTop.value
})

function readCssLength(name: string, fallback: number) {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  if (!value) return fallback

  const numeric = Number.parseFloat(value)
  if (!Number.isFinite(numeric)) return fallback
  if (value.endsWith('rem')) {
    return numeric * Number.parseFloat(getComputedStyle(document.documentElement).fontSize || '16')
  }
  return numeric
}

function sync() {
  const root = document.documentElement
  viewportHeight.value = window.innerHeight
  contentHeight.value = root.scrollHeight
  scrollTop.value = window.scrollY || root.scrollTop
  trackHeight.value = track.value?.clientHeight || window.innerHeight
}

function scheduleSync() {
  if (animationFrame) return
  animationFrame = window.requestAnimationFrame(() => {
    animationFrame = 0
    sync()
  })
}

function onPointerDown(event: PointerEvent) {
  if (!isScrollable.value) return
  event.preventDefault()
  event.stopPropagation()
  isDragging.value = true
  dragStartY = event.clientY
  dragStartScrollTop = scrollTop.value
  window.addEventListener('pointermove', onPointerMove, { passive: false })
  window.addEventListener('pointerup', stopDragging, { once: true })
}

function onPointerMove(event: PointerEvent) {
  if (!isDragging.value || maxThumbTop.value <= 0) return
  event.preventDefault()
  const scrollDelta = (event.clientY - dragStartY) * (maxScrollTop.value / maxThumbTop.value)
  window.scrollTo({ top: dragStartScrollTop + scrollDelta, behavior: 'auto' })
}

function stopDragging() {
  isDragging.value = false
  window.removeEventListener('pointermove', onPointerMove)
}

function onKeydown(event: KeyboardEvent) {
  if (!isScrollable.value) return

  const pageStep = Math.max(viewportHeight.value * 0.9, 1)
  let nextTop: number | null = null

  if (event.key === 'ArrowDown') nextTop = scrollTop.value + 40
  if (event.key === 'ArrowUp') nextTop = scrollTop.value - 40
  if (event.key === 'PageDown') nextTop = scrollTop.value + pageStep
  if (event.key === 'PageUp') nextTop = scrollTop.value - pageStep
  if (event.key === 'Home') nextTop = 0
  if (event.key === 'End') nextTop = maxScrollTop.value

  if (nextTop === null) return
  event.preventDefault()
  window.scrollTo({ top: Math.max(0, Math.min(nextTop, maxScrollTop.value)), behavior: 'auto' })
}

onMounted(() => {
  sync()
  window.addEventListener('scroll', scheduleSync, { passive: true })
  window.addEventListener('resize', scheduleSync)
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(scheduleSync)
    resizeObserver.observe(document.documentElement)
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', scheduleSync)
  window.removeEventListener('resize', scheduleSync)
  window.visualViewport?.removeEventListener('resize', scheduleSync)
  window.removeEventListener('pointermove', onPointerMove)
  resizeObserver?.disconnect()
  if (animationFrame) window.cancelAnimationFrame(animationFrame)
})
</script>

<template>
  <div
    v-show="isScrollable"
    ref="track"
    class="overlay-scrollbar"
    :class="{
      'is-dragging': isDragging,
      'is-hovered': isHovered,
    }"
  >
    <div
      class="overlay-scrollbar-thumb"
      role="scrollbar"
      tabindex="0"
      aria-label="页面滚动条"
      aria-orientation="vertical"
      :aria-valuemin="0"
      :aria-valuemax="maxScrollTop"
      :aria-valuenow="scrollTop"
      :style="{
        height: `${thumbHeight}px`,
        transform: `translateY(${thumbTop}px)`,
      }"
      @pointerdown="onPointerDown"
      @pointerenter="isHovered = true"
      @pointerleave="isHovered = false"
      @keydown="onKeydown"
    />
  </div>
</template>

<style scoped>
.overlay-scrollbar {
  position: fixed;
  z-index: 80;
  inset-block: var(--kg-scrollbar-thumb-inset);
  inset-inline-start: auto;
  inset-inline-end: 0;
  width: var(--kg-scrollbar-width);
  pointer-events: none;
  opacity: 0.78;
  transition: opacity var(--swiss-duration-fast) var(--swiss-easing-default);
}

.overlay-scrollbar:not(.is-hovered):not(.is-dragging) {
  opacity: 0.58;
}

.overlay-scrollbar-thumb {
  position: absolute;
  inset-inline: var(--kg-scrollbar-thumb-inset);
  top: 0;
  min-height: var(--kg-scrollbar-thumb-min-size);
  border: 1px solid color-mix(in srgb, var(--kg-scrollbar-thumb) 48%, transparent);
  border-radius: var(--kg-scrollbar-radius);
  background: var(--kg-scrollbar-thumb);
  box-shadow: 0 2px 10px color-mix(in srgb, var(--kg-scrollbar-thumb) 28%, transparent);
  cursor: grab;
  pointer-events: auto;
  touch-action: none;
  transition: background-color var(--swiss-duration-fast) var(--swiss-easing-default), border-color var(--swiss-duration-fast) var(--swiss-easing-default), box-shadow var(--swiss-duration-fast) var(--swiss-easing-default);
}

.overlay-scrollbar-thumb:hover,
.overlay-scrollbar.is-hovered .overlay-scrollbar-thumb {
  border-color: color-mix(in srgb, var(--kg-scrollbar-thumb-hover) 60%, transparent);
  background: var(--kg-scrollbar-thumb-hover);
  box-shadow: 0 2px 14px color-mix(in srgb, var(--kg-scrollbar-thumb-hover) 38%, transparent);
}

.overlay-scrollbar.is-dragging .overlay-scrollbar-thumb {
  cursor: grabbing;
  background: var(--kg-scrollbar-thumb-hover);
}

@media (prefers-reduced-motion: reduce) {
  .overlay-scrollbar,
  .overlay-scrollbar-thumb {
    transition: none;
  }
}
</style>
