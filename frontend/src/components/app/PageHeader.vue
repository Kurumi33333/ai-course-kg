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
  <header class="page-header page-header-system flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 py-4 md:py-6 border-b border-border/40 mb-6">
    <div class="page-header-main flex items-center gap-3 min-w-0">
      <div
        v-if="$slots.leading"
        class="page-header-leading shrink-0"
      >
        <slot name="leading" />
      </div>
      <div class="page-header-copy space-y-1 min-w-0">
        <div
          v-if="eyebrow"
          class="page-header-eyebrow text-xs font-semibold uppercase tracking-wider text-muted-foreground"
        >
          {{ eyebrow }}
        </div>
        <h1
          ref="titleElement"
          class="page-header-title text-2xl md:text-3xl font-bold tracking-tight text-foreground"
          data-page-large-title
        >
          {{ title }}
        </h1>
        <p
          v-if="description"
          class="page-header-description text-sm text-muted-foreground leading-relaxed"
        >
          {{ description }}
        </p>
      </div>
    </div>
    <div
      v-if="$slots.actions"
      class="page-header-actions flex items-center gap-2 shrink-0 flex-wrap"
    >
      <slot name="actions" />
    </div>
  </header>
</template>
