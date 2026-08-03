<script setup lang="ts">
import { nextTick } from 'vue'
import Pressable from '../motion/Pressable.vue'

defineProps<{ active?: boolean }>()
const emit = defineEmits<{ click: [] }>()

function handleKeydown(event: KeyboardEvent) {
  if (event.altKey || event.ctrlKey || event.metaKey) return

  const direction = event.key === 'ArrowLeft' || event.key === 'ArrowUp'
    ? -1
    : event.key === 'ArrowRight' || event.key === 'ArrowDown'
      ? 1
      : 0
  const currentTab = event.currentTarget as HTMLButtonElement
  const tablist = currentTab.closest('[role="tablist"]')
  if (!tablist) return

  const tabs = Array.from(tablist.querySelectorAll<HTMLButtonElement>('button[role="tab"]'))
    .filter((tab) => tab.closest('[role="tablist"]') === tablist)
  const currentIndex = tabs.indexOf(currentTab)
  if (currentIndex < 0 || (!direction && event.key !== 'Home' && event.key !== 'End')) return

  const nextIndex = event.key === 'Home'
    ? 0
    : event.key === 'End'
      ? tabs.length - 1
      : (currentIndex + direction + tabs.length) % tabs.length
  const nextTab = tabs[nextIndex]
  if (!nextTab) return

  event.preventDefault()
  nextTab.click()
  void nextTick(() => nextTab.focus())
}
</script>

<template>
  <Pressable>
    <button
      type="button"
      role="tab"
      :aria-selected="active === true"
      :tabindex="active ? 0 : -1"
      class="app-tab pb-4 text-sm font-bold"
      :class="active ? 'border-b-2 border-[var(--kg-primary)] text-[var(--kg-primary)]' : 'text-[var(--kg-muted-foreground)]'"
      @click="emit('click')"
      @keydown="handleKeydown"
    >
      <slot />
    </button>
  </Pressable>
</template>
