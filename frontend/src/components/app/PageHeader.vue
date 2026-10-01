<script setup lang="ts">
import { inject, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'
import { useElementBounding } from '@vueuse/core'
import { isPageTitleCollapsed, pageChromeKey } from '../layout/pageChrome'

const props = withDefaults(defineProps<{
  eyebrow?: string
  title: string
  description?: string
}>(), {
  eyebrow: undefined,
  description: undefined,
})

const chrome = inject(pageChromeKey, null)
const owner = Symbol('page-title')
const titleElement = useTemplateRef<HTMLElement>('titleElement')
const { bottom, height, update } = useElementBounding(titleElement)
const scrollY = chrome?.scrollY ?? ref(0)
const pageChromeHeight = ref(0)

function readPageChromeHeight() {
  const value = Number.parseFloat(
    getComputedStyle(document.documentElement).getPropertyValue('--page-chrome-height'),
  )
  pageChromeHeight.value = Number.isFinite(value) ? value : 0
}

function syncCollapsed() {
  update()
  chrome?.updateCollapsed(owner, isPageTitleCollapsed(bottom.value, height.value, pageChromeHeight.value))
}

onMounted(() => {
  readPageChromeHeight()
  chrome?.registerTitle(owner, props.title)
  syncCollapsed()
})
onBeforeUnmount(() => chrome?.unregisterTitle(owner))

watch(() => props.title, (title) => chrome?.updateTitle(owner, title))
watch(scrollY, syncCollapsed, { flush: 'post' })
watch([bottom, height], ([titleBottom, titleHeight]) => {
  chrome?.updateCollapsed(owner, isPageTitleCollapsed(titleBottom, titleHeight, pageChromeHeight.value))
}, { flush: 'post' })
</script>

<template>
  <header class="workspace-page-header">
    <div class="workspace-page-heading">
      <div
        v-if="$slots.leading"
        class="workspace-page-leading"
      >
        <slot name="leading" />
      </div>
      <div class="workspace-copy">
        <span
          v-if="eyebrow"
          class="workspace-page-eyebrow text-xs text-muted-foreground font-medium mb-1 block"
        >
          {{ eyebrow }}
        </span>
        <h1
          ref="titleElement"
          data-page-large-title
        >
          {{ title }}
        </h1>
        <p v-if="description">
          {{ description }}
        </p>
      </div>
    </div>
    <div
      v-if="$slots.actions"
      class="workspace-actions"
    >
      <slot name="actions" />
    </div>
  </header>
</template>
