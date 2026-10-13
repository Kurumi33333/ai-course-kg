<script setup lang="ts" generic="T">
import { computed } from 'vue'
import { AnimatePresence, Motion } from 'motion-v'
import { useReducedMotion } from '../../design/useReducedMotion'
import { motionTokens } from '../../design/motion'

type ListKey = string | number

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<{
  items: readonly T[]
  getKey: (item: T) => ListKey
  as?: string | null
  layout?: boolean | 'position'
}>(), {
  as: 'div',
  layout: 'position',
})

const reducedMotion = useReducedMotion()
const transition = computed(() => ({
  duration: reducedMotion.value ? 0 : motionTokens.duration.quick,
  ease: motionTokens.easing.out,
}))
</script>

<template>
  <AnimatePresence
    :as="props.as ?? undefined"
    :initial="false"
    v-bind="props.as ? $attrs : undefined"
  >
    <Motion
      v-for="(item, index) in props.items"
      :key="props.getKey(item)"
      as-child
      :initial="reducedMotion ? false : { opacity: 0, y: motionTokens.distance.surfaceEnter }"
      :animate="{ opacity: 1, y: 0 }"
      :exit="{ opacity: 0 }"
      :layout="reducedMotion ? false : props.layout"
      :transition="transition"
    >
      <slot
        :item="item"
        :index="index"
      />
    </Motion>
  </AnimatePresence>
</template>
