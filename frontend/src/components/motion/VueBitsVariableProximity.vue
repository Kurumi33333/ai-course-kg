<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { useReducedMotion } from '@/design/useReducedMotion'

const props = withDefaults(defineProps<{
  label: string
  fromFontVariationSettings: string
  toFontVariationSettings: string
  radius?: number
  className?: string
}>(), {
  radius: 160,
  className: '',
})

const rootRef = ref<HTMLElement | null>(null)
const letterRefs = ref<Array<HTMLElement | null>>([])
const reducedMotion = useReducedMotion()
const letters = computed(() => Array.from(props.label))
const axes = computed(() => {
  const fromValues = new Map<string, number>()
  const toValues = new Map<string, number>()

  function readSettings(source: string, target: Map<string, number>) {
    source.split(',').forEach((part) => {
      const match = part.trim().match(/^['"]?([a-zA-Z0-9]+)['"]?\s+(-?\d+(?:\.\d+)?)$/)
      const axis = match?.[1]
      const value = match?.[2]
      if (axis && value) target.set(axis, Number(value))
    })
  }

  readSettings(props.fromFontVariationSettings, fromValues)
  readSettings(props.toFontVariationSettings, toValues)
  return Array.from(fromValues, ([axis, fromValue]) => ({
    axis,
    fromValue,
    toValue: toValues.get(axis) ?? fromValue,
  }))
})

let animationFrameId: number | null = null
let pointerX = -9999
let pointerY = -9999

function setLetterRef(element: HTMLElement | null, index: number) {
  letterRefs.value[index] = element
}

function applySettings(element: HTMLElement, ratio: number) {
  let settings = ''
  const variableAxes = axes.value
  for (let index = 0; index < variableAxes.length; index += 1) {
    const axis = variableAxes[index]
    if (!axis) continue
    const value = axis.fromValue + (axis.toValue - axis.fromValue) * ratio
    if (index > 0) settings += ', '
    settings += "'" + axis.axis + "' " + value.toFixed(1)
  }
  element.style.fontVariationSettings = settings || props.fromFontVariationSettings
}

function updateLetters() {
  animationFrameId = null
  const root = rootRef.value
  if (!root || reducedMotion.value) return

  const rootRect = root.getBoundingClientRect()
  const radius = Math.max(props.radius, 1)
  for (let index = 0; index < letterRefs.value.length; index += 1) {
    const letter = letterRefs.value[index]
    if (!letter) continue

    const rect = letter.getBoundingClientRect()
    const centerX = rect.left + rect.width / 2 - rootRect.left
    const centerY = rect.top + rect.height / 2 - rootRect.top
    const distance = Math.hypot(pointerX - centerX, pointerY - centerY)
    const influence = Math.max(0, 1 - distance / radius)
    applySettings(letter, influence)
  }
}

function handlePointerMove(event: PointerEvent) {
  if (reducedMotion.value || (event.pointerType !== 'mouse' && event.pointerType !== 'pen')) return
  const root = rootRef.value
  if (!root) return

  const rect = root.getBoundingClientRect()
  pointerX = event.clientX - rect.left
  pointerY = event.clientY - rect.top
  if (animationFrameId === null) {
    animationFrameId = requestAnimationFrame(updateLetters)
  }
}

function resetLetters() {
  if (animationFrameId !== null) {
    cancelAnimationFrame(animationFrameId)
    animationFrameId = null
  }
  for (let index = 0; index < letterRefs.value.length; index += 1) {
    const letter = letterRefs.value[index]
    if (letter) letter.style.fontVariationSettings = props.fromFontVariationSettings
  }
}

onBeforeUnmount(resetLetters)
</script>

<template>
  <span
    ref="rootRef"
    :class="['landing-variable-proximity', props.className]"
    @pointermove="handlePointerMove"
    @pointerleave="resetLetters"
  >
    <span
      v-for="(letter, index) in letters"
      :key="index"
      :ref="(element) => setLetterRef(element as HTMLElement | null, index)"
      class="landing-variable-letter"
      aria-hidden="true"
      :style="{ fontVariationSettings: fromFontVariationSettings }"
    >
      {{ letter }}
    </span>
    <span class="sr-only">{{ label }}</span>
  </span>
</template>
