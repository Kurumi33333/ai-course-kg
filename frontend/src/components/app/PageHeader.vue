<script setup lang="ts">
import { inject, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'
import { useElementBounding } from '@vueuse/core'
import { pageChromeDesign } from '../../design/tokens'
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

function syncCollapsed() {
  update()
  chrome?.updateCollapsed(owner, isPageTitleCollapsed(bottom.value, height.value, pageChromeDesign.heightPx))
}

onMounted(() => {
  chrome?.registerTitle(owner, props.title)
  syncCollapsed()
})
onBeforeUnmount(() => chrome?.unregisterTitle(owner))

watch(() => props.title, (title) => chrome?.updateTitle(owner, title))
watch(scrollY, syncCollapsed, { flush: 'post' })
watch([bottom, height], ([titleBottom, titleHeight]) => {
  chrome?.updateCollapsed(owner, isPageTitleCollapsed(titleBottom, titleHeight, pageChromeDesign.heightPx))
}, { flush: 'post' })
</script>

<template>
  <header class="page-header page-header-system">
    <div class="page-header-main">
      <div
        v-if="$slots.leading"
        class="page-header-leading"
      >
        <slot name="leading" />
      </div>
      <div class="page-header-copy">
        <h1
          ref="titleElement"
          class="page-header-title"
          data-page-large-title
        >
          {{ title }}
        </h1>
        <p
          v-if="description"
          class="page-header-description"
        >
          {{ description }}
        </p>
      </div>
    </div>
    <div
      v-if="$slots.actions"
      class="page-header-actions"
    >
      <slot name="actions" />
    </div>
  </header>
</template>
