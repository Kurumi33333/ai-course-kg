<script setup lang="ts">
import { AnimatePresence, motion } from 'motion-v'
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useReducedMotion } from '../../composables/useReducedMotion'
import { motionTokens } from '../../design/motion'
import AppButton from './AppButton.vue'

const props = defineProps<{
  open: boolean
  label: string
  icon: string
}>()

const emit = defineEmits<{
  'update:open': [open: boolean]
}>()

const root = ref<HTMLElement | null>(null)
const reducedMotion = useReducedMotion()
let shouldReturnFocus = true

function setOpen(open: boolean) {
  emit('update:open', open)
}

function onDocumentPointerDown(event: PointerEvent) {
  if (!props.open || root.value?.contains(event.target as Node)) return
  shouldReturnFocus = false
  setOpen(false)
}

function onKeydown(event: KeyboardEvent) {
  if (!props.open || event.key !== 'Escape') return
  event.preventDefault()
  shouldReturnFocus = true
  setOpen(false)
}

watch(() => props.open, async (open) => {
  if (open) {
    shouldReturnFocus = true
    document.addEventListener('pointerdown', onDocumentPointerDown)
    window.addEventListener('keydown', onKeydown)
    await nextTick()
    root.value?.querySelector<HTMLElement>('.app-popover-panel input, .app-popover-panel button')?.focus()
  } else {
    document.removeEventListener('pointerdown', onDocumentPointerDown)
    window.removeEventListener('keydown', onKeydown)
    if (shouldReturnFocus) root.value?.querySelector<HTMLElement>('.app-popover-trigger button')?.focus()
  }
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onDocumentPointerDown)
  window.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <span
    ref="root"
    class="app-popover"
  >
    <span class="app-popover-trigger">
      <AppButton
        :icon="icon"
        :expanded="open"
        variant="secondary"
        @click="setOpen(!open)"
      >{{ label }}</AppButton>
    </span>
    <AnimatePresence>
      <motion.div
        v-if="open"
        class="app-popover-panel"
        :initial="reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98, y: -4 }"
        :animate="{ opacity: 1, scale: 1, y: 0 }"
        :exit="reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98, y: -4 }"
        :transition="reducedMotion
          ? { duration: motionTokens.duration.fast, ease: motionTokens.easing.standard }
          : motionTokens.spring.snappy"
      >
        <slot />
      </motion.div>
    </AnimatePresence>
  </span>
</template>
