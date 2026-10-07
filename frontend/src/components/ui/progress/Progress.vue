<script setup lang="ts">
import type { ProgressRootProps } from "reka-ui"
import type { HTMLAttributes } from "vue"
import { computed } from "vue"
import { reactiveOmit } from "@vueuse/core"
import { motion } from "motion-v"
import {
  ProgressIndicator,
  ProgressRoot,
} from "reka-ui"
import { cn } from "@/lib/utils"
import { useReducedMotion } from "@/composables/useReducedMotion"
import { motionTokens } from "@/design/motion"

const props = withDefaults(
  defineProps<ProgressRootProps & { class?: HTMLAttributes["class"] }>(),
  {
    modelValue: 0,
  },
)

const delegatedProps = reactiveOmit(props, "class")
const reducedMotion = useReducedMotion()
const progressOffset = computed(() => `${-100 + (props.modelValue ?? 0)}%`)
</script>

<template>
  <ProgressRoot
    data-slot="progress"
    v-bind="delegatedProps"
    :class="
      cn(
        'bg-primary/20 relative h-2 w-full overflow-hidden rounded-full',
        props.class,
      )
    "
  >
    <ProgressIndicator as-child>
      <motion.div
        data-slot="progress-indicator"
        :initial="false"
        :animate="{ x: progressOffset }"
        :transition="reducedMotion ? { duration: 0 } : { duration: motionTokens.duration.standard, ease: motionTokens.easing.out }"
        class="bg-primary h-full w-full flex-1"
      />
    </ProgressIndicator>
  </ProgressRoot>
</template>
