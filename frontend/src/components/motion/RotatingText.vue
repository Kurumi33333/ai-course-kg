<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { AnimatePresence, Motion } from 'motion-v'
import { useReducedMotion } from '@/design/useReducedMotion'
import { motionTokens } from '@/design/motion'

// Vue Bits Rotating Text adaptation: https://vue-bits.dev/text-animations/rotating-text
const props = withDefaults(defineProps<{
  texts: readonly string[]
  active?: boolean
  interval?: number
}>(), {
  active: true,
  interval: 3200,
})

const reducedMotion = useReducedMotion()
const index = ref(0)
const text = computed(() => props.texts[index.value] ?? props.texts[0] ?? '')
const initialState = computed(() => reducedMotion.value
  ? false
  : { opacity: 0, y: motionTokens.distance.surfaceEnter / 2 })
const exitState = computed(() => reducedMotion.value
  ? { opacity: 1, y: 0 }
  : { opacity: 0, y: -motionTokens.distance.surfaceEnter / 2 })
const transition = computed(() => ({
  duration: reducedMotion.value ? 0 : motionTokens.duration.quick,
  ease: motionTokens.easing.out,
}))

let rotationTimer: ReturnType<typeof setInterval> | undefined
let isMounted = false

function stopRotation() {
  if (rotationTimer !== undefined) {
    clearInterval(rotationTimer)
    rotationTimer = undefined
  }
}

function syncRotation() {
  stopRotation()
  if (!isMounted || !props.active || reducedMotion.value || props.texts.length < 2) return

  rotationTimer = setInterval(() => {
    index.value = (index.value + 1) % props.texts.length
  }, Math.max(props.interval, 1600))
}

watch(
  () => [props.active, props.interval, props.texts, reducedMotion.value],
  syncRotation,
)

onMounted(() => {
  isMounted = true
  syncRotation()
})

onBeforeUnmount(() => {
  isMounted = false
  stopRotation()
})
</script>

<template>
  <span
    class="rotating-text"
    aria-hidden="true"
  >
    <AnimatePresence
      mode="wait"
      :initial="false"
    >
      <Motion
        :key="text"
        as="span"
        class="rotating-text__item"
        :initial="initialState"
        :animate="{ opacity: 1, y: 0 }"
        :exit="exitState"
        :transition="transition"
      >
        {{ text }}
      </Motion>
    </AnimatePresence>
  </span>
</template>

<style scoped>
.rotating-text {
  display: inline-grid;
  min-width: 0;
  max-width: 100%;
  overflow: hidden;
  vertical-align: bottom;
  line-height: inherit;
}

.rotating-text__item {
  display: inline-block;
  grid-area: 1 / 1;
  min-width: 0;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  line-height: inherit;
}
</style>
