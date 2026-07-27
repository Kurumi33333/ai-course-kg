<script setup lang="ts">
import { AnimatePresence, motion } from 'motion-v'
import { nextTick, onBeforeUnmount, ref, useId, watch } from 'vue'
import { useReducedMotion } from '../../composables/useReducedMotion'
import { motionTokens } from '../../design/motion'
import AppClickable from './AppClickable.vue'
import AppIconButton from './AppIconButton.vue'

const props = defineProps<{
  open: boolean
  title: string
  description?: string
}>()

const emit = defineEmits<{ close: [] }>()
const panel = ref<HTMLElement | null>(null)
const reducedMotion = useReducedMotion()
const titleId = `app-sheet-title-${useId()}`
let returnFocus: HTMLElement | null = null
let previousBodyOverflow = ''

const focusableSelector = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

function setPanelRef(value: unknown) {
  if (value instanceof HTMLElement) {
    panel.value = value
    return
  }

  panel.value = (value as { $el?: HTMLElement } | null)?.$el ?? null
}

function close() {
  emit('close')
}

function onKeydown(event: KeyboardEvent) {
  if (!props.open) return
  if (event.key === 'Escape') {
    event.preventDefault()
    close()
    return
  }
  if (event.key !== 'Tab' || !panel.value) return
  const focusable = Array.from(panel.value.querySelectorAll<HTMLElement>(focusableSelector))
  if (!focusable.length) {
    event.preventDefault()
    panel.value.focus()
    return
  }
  const first = focusable[0]
  const last = focusable[focusable.length - 1]
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first.focus()
  }
}

watch(() => props.open, async (open) => {
  if (open) {
    returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    previousBodyOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKeydown)
    await nextTick()
    const firstFocusable = panel.value?.querySelector<HTMLElement>(focusableSelector)
    ;(firstFocusable || panel.value)?.focus()
  } else {
    document.body.style.overflow = previousBodyOverflow
    window.removeEventListener('keydown', onKeydown)
    returnFocus?.focus()
    returnFocus = null
  }
})

onBeforeUnmount(() => {
  document.body.style.overflow = previousBodyOverflow
  window.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <Teleport to="body">
    <AnimatePresence>
      <motion.div
        v-if="open"
        class="app-sheet-layer"
        :initial="{ opacity: 0 }"
        :animate="{ opacity: 1 }"
        :exit="{ opacity: 0 }"
        :transition="{ duration: motionTokens.duration.fast, ease: motionTokens.easing.standard }"
      >
        <AppClickable
          class="app-sheet-backdrop"
          label="关闭面板"
          @click="close"
        />
        <motion.aside
          :ref="setPanelRef"
          class="app-sheet-panel"
          role="dialog"
          aria-modal="true"
          :aria-labelledby="titleId"
          tabindex="-1"
          :initial="reducedMotion ? { opacity: 0 } : { opacity: 0, x: '100%' }"
          :animate="{ opacity: 1, x: 0 }"
          :exit="reducedMotion ? { opacity: 0 } : { opacity: 0, x: '100%' }"
          :transition="reducedMotion
            ? { duration: motionTokens.duration.fast, ease: motionTokens.easing.standard }
            : motionTokens.spring.sheet"
        >
          <header class="app-sheet-header">
            <div>
              <h2 :id="titleId">
                {{ title }}
              </h2>
              <p v-if="description">
                {{ description }}
              </p>
            </div>
            <AppIconButton
              icon="x"
              label="关闭面板"
              variant="ghost"
              @click="close"
            />
          </header>
          <div class="app-sheet-content">
            <slot />
          </div>
        </motion.aside>
      </motion.div>
    </AnimatePresence>
  </Teleport>
</template>
