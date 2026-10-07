<script setup lang="ts">
withDefaults(defineProps<{
  hasContext?: boolean
  contextLabel?: string
  contextClass?: string
  mainClass?: string
}>(), {
  hasContext: true,
  contextLabel: '页面上下文',
  contextClass: undefined,
  mainClass: undefined,
})
</script>

<template>
  <div class="workspace-columns">
    <div
      class="workspace-primary-column"
      :class="mainClass"
    >
      <slot />
    </div>

    <aside
      v-if="hasContext && $slots.context"
      class="workspace-context-rail"
      :class="contextClass"
      :aria-label="contextLabel"
    >
      <slot name="context" />
    </aside>
  </div>
</template>
