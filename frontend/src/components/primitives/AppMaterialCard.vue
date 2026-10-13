<script setup lang="ts">
import { computed, useAttrs, type CSSProperties } from 'vue'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<{
  contentClass?: string
}>(), {
  contentClass: '',
})

const attrs = useAttrs()

const cardAttrs = computed(() => {
  const result = { ...attrs }
  delete result.class
  delete result.style
  return result
})

const cardClass = computed(() => [
  'dashboard-glass-card',
  attrs.class,
])
const cardStyle = computed(() => attrs.style as Partial<CSSProperties> | undefined)
</script>

<template>
  <div
    v-bind="cardAttrs"
    :class="cardClass"
    :style="cardStyle"
  >
    <div
      class="dashboard-glass-card__content"
      :class="props.contentClass"
    >
      <slot />
    </div>
  </div>
</template>
