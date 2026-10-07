<script setup lang="ts">
import type { TabsIndicatorProps } from 'reka-ui'
import type { HTMLAttributes } from 'vue'
import { reactiveOmit } from '@vueuse/core'
import { motion } from 'motion-v'
import { TabsIndicator } from 'reka-ui'
import { cn } from '@/lib/utils'
import { useReducedMotion } from '@/composables/useReducedMotion'
import { motionTokens } from '@/design/motion'

const props = defineProps<TabsIndicatorProps & { class?: HTMLAttributes['class'] }>()

const delegatedProps = reactiveOmit(props, 'class')
const reducedMotion = useReducedMotion()
</script>

<template>
  <TabsIndicator
    data-slot="tabs-indicator"
    v-bind="delegatedProps"
    :as-child="true"
    :class="cn('pointer-events-none', props.class)"
  >
    <motion.div
      layout
      :transition="reducedMotion ? { duration: 0 } : { duration: motionTokens.duration.quick, ease: motionTokens.easing.out }"
    >
      <slot />
    </motion.div>
  </TabsIndicator>
</template>
