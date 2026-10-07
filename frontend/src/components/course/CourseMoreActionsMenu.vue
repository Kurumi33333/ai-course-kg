<script lang="ts">
import type { Component } from 'vue'
import type { RouteLocationRaw } from 'vue-router'

export interface CourseMoreActionsMenuItem {
  id: string
  label: string
  icon?: Component
  to?: RouteLocationRaw
  separator?: boolean
  disabled?: boolean
  destructive?: boolean
}
</script>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, shallowRef, useId, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { useElementSize } from '@vueuse/core'
import { LayoutGroup, motion } from 'motion-v'
import { useReducedMotion } from '@/composables/useReducedMotion'
import { motionTokens } from '@/design/motion'

const props = defineProps<{
  items: readonly CourseMoreActionsMenuItem[]
  label: string
}>()
const emit = defineEmits<{ select: [id: string] }>()

const isOpen = ref(false)
const activeItem = ref(props.items.find(item => !item.separator && !item.disabled)?.id)
const hoveredItem = ref<string | null>(null)
const containerRef = ref<HTMLElement | null>(null)
const triggerRef = ref<HTMLButtonElement | null>(null)
const contentRef = ref<HTMLElement | null>(null)
const { height: contentHeight } = useElementSize(contentRef)
const reducedMotion = useReducedMotion()
const menuId = `course-more-actions-menu-${useId()}`
const dimensions = shallowRef<{ size: number, width: number, closedRadius: number, openRadius: number } | null>(null)

const surfaceTransition = computed(() => reducedMotion.value
  ? { duration: 0 }
  : { duration: motionTokens.duration.standard, ease: motionTokens.easing.out })
const indicatorTransition = computed(() => reducedMotion.value
  ? { duration: 0 }
  : { duration: motionTokens.duration.quick, ease: motionTokens.easing.out })
const surfaceStyle = computed(() => dimensions.value ? {
  width: isOpen.value ? dimensions.value.width : dimensions.value.size,
  height: isOpen.value ? Math.max(dimensions.value.size, Math.ceil(contentHeight.value)) : dimensions.value.size,
  borderRadius: isOpen.value ? dimensions.value.openRadius : dimensions.value.closedRadius,
} : {})

onMounted(() => {
  const style = getComputedStyle(containerRef.value!)
  const read = (name: string) => Number.parseFloat(style.getPropertyValue(name))
  const size = read('--kg-menu-morph-size')
  dimensions.value = {
    size,
    width: read('--kg-menu-morph-width'),
    closedRadius: Math.min(read('--kg-menu-morph-radius-closed'), size / 2),
    openRadius: read('--kg-menu-morph-radius-open'),
  }
})

watch(isOpen, (open, _, cleanup) => {
  if (!open) return
  const handleOutside = (event: MouseEvent) => {
    if (!containerRef.value?.contains(event.target as Node)) isOpen.value = false
  }
  const handleEscape = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && !event.defaultPrevented) void handleKeydown(event)
  }
  document.addEventListener('mousedown', handleOutside)
  document.addEventListener('keydown', handleEscape)
  cleanup(() => {
    document.removeEventListener('mousedown', handleOutside)
    document.removeEventListener('keydown', handleEscape)
  })
})

function showIndicator(item: CourseMoreActionsMenuItem) {
  return hoveredItem.value ? hoveredItem.value === item.id : activeItem.value === item.id
}

function selectItem(item: CourseMoreActionsMenuItem) {
  if (item.disabled) return
  activeItem.value = item.id
  emit('select', item.id)
  isOpen.value = false
}

async function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && isOpen.value) {
    event.preventDefault()
    event.stopPropagation()
    isOpen.value = false
    await nextTick()
    triggerRef.value?.focus({ preventScroll: true })
    return
  }
  if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
  event.preventDefault()
  isOpen.value = true
  await nextTick()
  const items = [...contentRef.value!.querySelectorAll<HTMLElement>('[role="menuitem"]:not([disabled])')]
  const current = items.indexOf(document.activeElement as HTMLElement)
  const index = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1
    : event.key === 'ArrowDown' ? (current + 1) % items.length
      : (current < 0 ? items.length - 1 : (current - 1 + items.length) % items.length)
  items[index]?.focus({ preventScroll: true })
}
</script>

<template>
  <div
    ref="containerRef"
    class="course-more-actions-menu"
    :data-state="isOpen ? 'open' : 'closed'"
    :data-shape="isOpen ? undefined : 'pill'"
    @keydown="handleKeydown"
  >
    <LayoutGroup :id="menuId">
      <motion.div
        layout
        :initial="false"
        :style="surfaceStyle"
        :transition="surfaceTransition"
        class="course-more-actions-menu-surface bg-background text-foreground border border-border"
        :data-shape="isOpen ? undefined : 'pill'"
        :class="isOpen ? 'shadow-(--kg-shadow-floating)' : 'shadow-xs hover:bg-accent active:bg-muted'"
        @click="!isOpen && (isOpen = true)"
      >
        <motion.button
          :ref="(element: unknown) => { triggerRef = (element as { $el?: HTMLButtonElement })?.$el ?? element as HTMLButtonElement }"
          type="button"
          :aria-label="label"
          aria-haspopup="menu"
          :aria-expanded="isOpen"
          :aria-controls="menuId"
          :tabindex="isOpen ? -1 : 0"
          :initial="false"
          :animate="{ opacity: isOpen ? 0 : 1 }"
          :transition="indicatorTransition"
          class="course-more-actions-menu-trigger text-foreground"
          :style="{ pointerEvents: isOpen ? 'none' : 'auto' }"
          @mousedown.prevent
          @click.stop="isOpen = true"
        >
          <slot name="trigger" />
        </motion.button>

        <div
          :id="menuId"
          ref="contentRef"
          class="course-more-actions-menu-measure"
          :inert="!isOpen"
          :aria-hidden="!isOpen"
        >
          <motion.div
            layout
            :initial="false"
            :animate="{ opacity: isOpen ? 1 : 0 }"
            :transition="{ duration: reducedMotion ? 0 : isOpen ? motionTokens.duration.standard : motionTokens.duration.quick, ease: motionTokens.easing.out }"
            class="course-more-actions-menu-content"
            :style="{ pointerEvents: isOpen ? 'auto' : 'none' }"
          >
            <ul
              role="menu"
              :aria-label="label"
              class="course-more-actions-menu-list"
            >
              <template
                v-for="item in items"
                :key="item.id"
              >
                <motion.li
                  v-if="item.separator"
                  role="separator"
                  :initial="false"
                  :animate="{ opacity: isOpen ? 1 : 0 }"
                  :transition="indicatorTransition"
                  class="course-more-actions-menu-separator bg-border"
                />
                <motion.li
                  v-else
                  role="none"
                  :initial="{ opacity: 0 }"
                  :animate="{ opacity: isOpen ? 1 : 0 }"
                  :transition="indicatorTransition"
                  @mouseenter="!item.disabled && (hoveredItem = item.id)"
                  @mouseleave="hoveredItem = null"
                >
                  <component
                    :is="item.to ? RouterLink : 'button'"
                    :to="item.to"
                    :type="item.to ? undefined : 'button'"
                    :disabled="item.disabled"
                    :aria-disabled="item.disabled || undefined"
                    role="menuitem"
                    class="course-more-actions-menu-item"
                    :data-active="activeItem === item.id || undefined"
                    :data-highlighted="showIndicator(item) || undefined"
                    :data-destructive="item.destructive || undefined"
                    @click.stop="selectItem(item)"
                    @focus="hoveredItem = item.id"
                    @blur="hoveredItem = null"
                  >
                    <motion.div
                      v-if="showIndicator(item)"
                      layout-id="activeIndicator"
                      class="course-more-actions-menu-indicator"
                      :transition="indicatorTransition"
                    />
                    <motion.div
                      v-if="showIndicator(item)"
                      layout-id="leftBar"
                      class="course-more-actions-menu-bar"
                      :transition="indicatorTransition"
                    />
                    <component
                      :is="item.icon"
                      v-if="item.icon"
                      class="course-more-actions-menu-icon"
                    />
                    <span class="course-more-actions-menu-label">{{ item.label }}</span>
                  </component>
                </motion.li>
              </template>
            </ul>
          </motion.div>
        </div>
      </motion.div>
    </LayoutGroup>
  </div>
</template>

<style scoped>
.course-more-actions-menu { position: relative; flex: none; width: var(--kg-menu-morph-size); height: var(--kg-menu-morph-size); }
.course-more-actions-menu[data-state='open'] { z-index: 50; }
.course-more-actions-menu:has(.course-more-actions-menu-trigger:focus-visible) { outline: calc(2 * var(--swiss-border-width)) solid color-mix(in srgb, var(--ring) 40%, transparent); outline-offset: var(--swiss-border-width); border-radius: var(--kg-menu-morph-radius-closed); }
.course-more-actions-menu-surface { position: absolute; top: 0; right: 0; width: var(--kg-menu-morph-size); height: var(--kg-menu-morph-size); border-radius: var(--kg-menu-morph-radius-closed); overflow: hidden; cursor: pointer; transform-origin: top right; }
.course-more-actions-menu-trigger { position: absolute; inset: 0; width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; border: 0; padding: 0; background: transparent; cursor: pointer; }
.course-more-actions-menu-trigger :deep(svg) { width: var(--kg-menu-morph-icon-size); height: var(--kg-menu-morph-icon-size); }
.course-more-actions-menu-measure { width: calc(var(--kg-menu-morph-width) - 2 * var(--swiss-border-width)); }
.course-more-actions-menu-content { padding: var(--swiss-space-2); }
.course-more-actions-menu-list { display: flex; flex-direction: column; gap: var(--kg-menu-morph-gap); margin: 0; padding: 0; list-style: none; }
.course-more-actions-menu-item { position: relative; display: flex; width: 100%; align-items: center; gap: var(--swiss-space-3); border: 0; border-radius: var(--kg-menu-morph-radius-item); padding: var(--swiss-space-2) 0 var(--swiss-space-2) var(--swiss-space-3); background: transparent; color: var(--muted-foreground); font-size: var(--kg-menu-morph-font-size); line-height: var(--swiss-space-5); text-align: left; text-decoration: none; cursor: pointer; }
.course-more-actions-menu-item:hover, .course-more-actions-menu-item:focus-visible, .course-more-actions-menu-item[data-highlighted] { color: var(--primary); }
.course-more-actions-menu-item:focus-visible { outline: var(--swiss-border-width) solid var(--ring); outline-offset: calc(-1 * var(--swiss-border-width)); }
.course-more-actions-menu-item:disabled, .course-more-actions-menu-item[aria-disabled='true'] { pointer-events: none; opacity: 0.5; }
.course-more-actions-menu-indicator { position: absolute; inset: 0; border-radius: var(--kg-menu-morph-radius-item); background: var(--accent); pointer-events: none; }
.course-more-actions-menu-bar { position: absolute; left: 0; top: 0; bottom: 0; margin-block: auto; width: var(--kg-menu-morph-bar-width); height: var(--swiss-space-5); border-radius: var(--swiss-radius-full); background: var(--primary); pointer-events: none; }
.course-more-actions-menu-item[data-destructive]:hover, .course-more-actions-menu-item[data-destructive]:focus-visible, .course-more-actions-menu-item[data-destructive][data-highlighted] { color: var(--destructive); }
.course-more-actions-menu-item[data-destructive] .course-more-actions-menu-indicator { background: color-mix(in srgb, var(--destructive) 10%, var(--popover)); }
.course-more-actions-menu-item[data-destructive] .course-more-actions-menu-bar { background: var(--destructive); }
.course-more-actions-menu-icon { position: relative; z-index: 1; width: var(--kg-menu-morph-icon-size); height: var(--kg-menu-morph-icon-size); flex: none; }
.course-more-actions-menu-label { position: relative; z-index: 1; font-weight: var(--swiss-weight-medium); }
.course-more-actions-menu-separator { height: var(--swiss-border-width); margin-block: var(--kg-menu-morph-separator-space); }
</style>
