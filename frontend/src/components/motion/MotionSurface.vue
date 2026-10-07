<script setup lang="ts">
import type { ComponentPublicInstance } from 'vue'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useAttrs } from 'vue'
import { Motion } from 'motion-v'
import { useReducedMotion } from '@/composables/useReducedMotion'
import { motionTokens } from '@/design/motion'

type MotionSurfaceKind = 'menu' | 'modal' | 'sheet' | 'overlay' | 'tooltip' | 'tab' | 'collapsible'

const props = withDefaults(defineProps<{
  kind: MotionSurfaceKind
  presence?: boolean
  side?: 'top' | 'right' | 'bottom' | 'left'
}>(), {
  presence: false,
  side: 'right',
})

const attrs = useAttrs()
const reducedMotion = useReducedMotion()
const surfaceRef = ref<HTMLElement | ComponentPublicInstance | null>(null)
const isOpen = ref(isVisibleState(attrs['data-state'] as string | undefined))
let stateObserver: MutationObserver | undefined

function isVisibleState(state: string | undefined) {
  return !state || state === 'open' || state === 'active' || state.endsWith('-open')
}

function resolveElement(value: unknown): HTMLElement | null {
  if (typeof HTMLElement !== 'undefined' && value instanceof HTMLElement) return value
  if (value && typeof value === 'object' && '$el' in value) {
    return resolveElement((value as { $el?: unknown }).$el)
  }
  return null
}

const hiddenState = computed(() => {
  switch (props.kind) {
    case 'overlay':
      return { opacity: 0 }
    case 'sheet':
      return {
        opacity: 1,
        x: props.side === 'left' ? '-100%' : props.side === 'right' ? '100%' : 0,
        y: props.side === 'top' ? '-100%' : props.side === 'bottom' ? '100%' : 0,
      }
    case 'tooltip':
      return { opacity: 0, y: motionTokens.distance.surfaceEnter }
    case 'modal':
      return { opacity: 0, y: motionTokens.distance.surfaceEnter }
    case 'collapsible':
      return { opacity: 0, height: 0 }
    case 'tab':
      return { opacity: 0, y: motionTokens.distance.surfaceEnter }
    case 'menu':
      return { opacity: 0, y: -motionTokens.distance.surfaceEnter }
    default:
      return { opacity: 0 }
  }
})

const visibleState = computed(() => props.kind === 'collapsible'
  ? { opacity: 1, height: 'auto', y: 0 }
  : { opacity: 1, x: 0, y: 0 })

const exitState = computed(() => {
  switch (props.kind) {
    case 'menu':
      return { opacity: 0, y: -motionTokens.distance.surfaceEnter / 2 }
    case 'modal':
    case 'tooltip':
    case 'tab':
      return { opacity: 0, y: motionTokens.distance.surfaceEnter / 2 }
    default:
      return hiddenState.value
  }
})
const targetState = computed(() => {
  if (!reducedMotion.value) return isOpen.value ? visibleState.value : exitState.value

  const state = { opacity: isOpen.value ? 1 : 0, x: 0, y: 0 }
  return props.kind === 'collapsible'
    ? { ...state, height: isOpen.value ? 'auto' : 0 }
    : state
})
const transition = computed(() => {
  if (reducedMotion.value) return { duration: 0 }
  const duration = props.kind === 'tooltip'
    ? motionTokens.duration.micro
    : props.kind === 'sheet' || props.kind === 'modal' || props.kind === 'collapsible'
      ? motionTokens.duration.standard
      : motionTokens.duration.quick
  return { duration, ease: motionTokens.easing.out }
})

onMounted(async () => {
  await nextTick()
  const element = resolveElement(surfaceRef.value)
  if (!element) return

  const readState = () => {
    if (element.dataset.state) isOpen.value = isVisibleState(element.dataset.state)
  }
  readState()
  stateObserver = new MutationObserver(readState)
  stateObserver.observe(element, { attributes: true, attributeFilter: ['data-state'] })
})

onBeforeUnmount(() => stateObserver?.disconnect())

</script>

<template>
  <Motion
    ref="surfaceRef"
    as="div"
    :data-motion-surface="kind"
    :data-motion-presence="presence ? 'true' : undefined"
    :initial="reducedMotion ? false : hiddenState"
    :animate="targetState"
    :transition="transition"
    :class="kind === 'collapsible' ? 'overflow-hidden' : undefined"
  >
    <slot />
  </Motion>
</template>
