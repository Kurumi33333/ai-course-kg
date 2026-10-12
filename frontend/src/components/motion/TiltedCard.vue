<script setup lang="ts">
import { Motion } from 'motion-v'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useReducedMotion } from '../../design/useReducedMotion'

// Adapted from Vue Bits TiltedCard: https://vue-bits.dev/components/tilted-card
const props = withDefaults(defineProps<{
  surfaceClass?: string
  rotateAmplitude?: number
  scaleOnHover?: number
}>(), {
  surfaceClass: '',
  rotateAmplitude: 2.5,
  scaleOnHover: 1.015,
})

const cardElement = ref<HTMLElement | null>(null)
const rotateX = ref(0)
const rotateY = ref(0)
const scale = ref(1)
const hasFinePointer = ref(false)
const reducedMotion = useReducedMotion()
let finePointerQuery: MediaQueryList | undefined

const motionTarget = computed(() => ({
  rotateX: reducedMotion.value ? 0 : rotateX.value,
  rotateY: reducedMotion.value ? 0 : rotateY.value,
  scale: reducedMotion.value ? 1 : scale.value,
}))

const motionTransition = computed(() => reducedMotion.value
  ? { duration: 0 }
  : { type: 'spring' as const, damping: 30, stiffness: 100, mass: 2 })

function resetTilt() {
  rotateX.value = 0
  rotateY.value = 0
  scale.value = 1
}

function syncPointerSupport() {
  hasFinePointer.value = finePointerQuery?.matches ?? false
  if (!hasFinePointer.value || reducedMotion.value) resetTilt()
}

function handlePointerMove(event: PointerEvent) {
  const element = cardElement.value
  if (!element || !hasFinePointer.value || reducedMotion.value || event.pointerType !== 'mouse') {
    resetTilt()
    return
  }

  const bounds = element.getBoundingClientRect()
  if (!bounds.width || !bounds.height) return

  const horizontal = ((event.clientX - bounds.left) / bounds.width - 0.5) * 2
  const vertical = ((event.clientY - bounds.top) / bounds.height - 0.5) * 2
  rotateX.value = Math.max(-props.rotateAmplitude, Math.min(props.rotateAmplitude, -vertical * props.rotateAmplitude))
  rotateY.value = Math.max(-props.rotateAmplitude, Math.min(props.rotateAmplitude, horizontal * props.rotateAmplitude))
  scale.value = props.scaleOnHover
}

onMounted(() => {
  if (typeof window.matchMedia !== 'function') return
  finePointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)')
  syncPointerSupport()
  finePointerQuery.addEventListener('change', syncPointerSupport)
})

watch(reducedMotion, (isReduced) => {
  if (isReduced) resetTilt()
})

onBeforeUnmount(() => {
  finePointerQuery?.removeEventListener('change', syncPointerSupport)
})
</script>

<template>
  <figure
    ref="cardElement"
    class="vue-bits-tilted-card"
    @pointermove="handlePointerMove"
    @pointerleave="resetTilt"
  >
    <Motion
      as="div"
      class="vue-bits-tilted-card__surface"
      :class="props.surfaceClass"
      :animate="motionTarget"
      :transition="motionTransition"
    >
      <slot />
    </Motion>
  </figure>
</template>

<style scoped>
.vue-bits-tilted-card {
  position: relative;
  display: block;
  margin: 0;
  perspective: 800px;
}

.vue-bits-tilted-card__surface {
  width: 100%;
  height: 100%;
  transform-style: preserve-3d;
}
</style>
