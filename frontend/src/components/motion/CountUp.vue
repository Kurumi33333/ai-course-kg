<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useReducedMotion } from '../../design/useReducedMotion'

// Adapted from Vue Bits Count Up: https://vue-bits.dev/text-animations/count-up
const props = withDefaults(defineProps<{
  to: number
  from?: number
  duration?: number
  delay?: number
  startWhen?: boolean
  separator?: string
}>(), {
  from: 0,
  duration: 0.7,
  delay: 0,
  startWhen: true,
  separator: '',
})

const element = ref<HTMLSpanElement | null>(null)
const reducedMotion = useReducedMotion()
let currentValue = props.from
let isInView = false
let hasStarted = false
let animationFrame: number | null = null
let delayTimer: ReturnType<typeof setTimeout> | null = null
let intersectionObserver: IntersectionObserver | null = null
let animationStartTime: number | null = null

function formatNumber(value: number) {
  const rounded = Math.round(value)
  if (!props.separator) return String(rounded)

  return new Intl.NumberFormat('en-US', { useGrouping: true })
    .format(rounded)
    .replace(/,/g, props.separator)
}

function updateDisplay() {
  if (element.value) element.value.textContent = formatNumber(currentValue)
}

function cancelAnimation() {
  if (animationFrame !== null) {
    cancelAnimationFrame(animationFrame)
    animationFrame = null
  }
  if (delayTimer !== null) {
    clearTimeout(delayTimer)
    delayTimer = null
  }
  animationStartTime = null
}

function animate(timestamp: number) {
  if (animationStartTime === null) animationStartTime = timestamp

  const duration = Math.max(props.duration * 1000, 1)
  const progress = Math.min((timestamp - animationStartTime) / duration, 1)
  const easedProgress = 1 - (1 - progress) ** 3
  currentValue = props.from + (props.to - props.from) * easedProgress
  updateDisplay()

  if (progress < 1) {
    animationFrame = requestAnimationFrame(animate)
    return
  }

  currentValue = props.to
  updateDisplay()
  animationFrame = null
  animationStartTime = null
}

function startAnimation() {
  if (hasStarted || !isInView || !props.startWhen) return
  hasStarted = true

  if (reducedMotion.value || props.duration <= 0) {
    currentValue = props.to
    updateDisplay()
    return
  }

  const begin = () => {
    delayTimer = null
    animationFrame = requestAnimationFrame(animate)
  }

  if (props.delay > 0) delayTimer = setTimeout(begin, props.delay * 1000)
  else begin()
}

function observeVisibility() {
  if (!element.value) return
  if (typeof IntersectionObserver === 'undefined') {
    isInView = true
    startAnimation()
    return
  }

  intersectionObserver = new IntersectionObserver(([entry]) => {
    if (!entry?.isIntersecting) return
    isInView = true
    intersectionObserver?.disconnect()
    intersectionObserver = null
    startAnimation()
  }, { threshold: 0.01 })
  intersectionObserver.observe(element.value)
}

watch([() => props.from, () => props.to, () => props.duration], () => {
  cancelAnimation()
  hasStarted = false
  currentValue = reducedMotion.value ? props.to : props.from
  updateDisplay()
  if (reducedMotion.value) hasStarted = true
  else startAnimation()
})

watch(() => props.startWhen, (shouldStart) => {
  if (shouldStart) startAnimation()
})

watch(reducedMotion, (isReduced) => {
  if (!isReduced) return
  cancelAnimation()
  currentValue = props.to
  hasStarted = true
  updateDisplay()
})

onMounted(() => {
  currentValue = reducedMotion.value ? props.to : props.from
  updateDisplay()
  if (reducedMotion.value) {
    hasStarted = true
    return
  }
  observeVisibility()
})

onBeforeUnmount(() => {
  cancelAnimation()
  intersectionObserver?.disconnect()
  intersectionObserver = null
})
</script>

<template>
  <!-- The hidden sizer holds the final value's width, so counting never reflows neighbours. -->
  <span class="count-up">
    <span
      class="count-up__sizer"
      aria-hidden="true"
    >{{ formatNumber(props.to) }}</span>
    <span
      ref="element"
      class="count-up__value"
    >{{ formatNumber(reducedMotion ? props.to : props.from) }}</span>
  </span>
</template>

<style scoped>
.count-up {
  display: inline-grid;
  justify-items: start;
  font-variant-numeric: tabular-nums;
}

.count-up__sizer,
.count-up__value {
  grid-area: 1 / 1;
}

.count-up__sizer {
  visibility: hidden;
}
</style>
