<script setup lang="ts">
import type { CheckboxRootEmits, CheckboxRootProps } from "reka-ui"
import type { HTMLAttributes } from "vue"
import { Check } from "@/components/icons/lucide-motion-adapter"
import { reactiveOmit } from "@vueuse/core"
import { motion } from "motion-v"
import { CheckboxIndicator, CheckboxRoot, useForwardPropsEmits } from "reka-ui"
import { cn } from "@/lib/utils"
import { vSmoothCorner } from "@/directives/smoothCorner"
import { useReducedMotion } from "@/design/useReducedMotion"
import { motionTokens } from "@/design/motion"

const props = defineProps<CheckboxRootProps & { class?: HTMLAttributes["class"] }>()
const emits = defineEmits<CheckboxRootEmits>()
const delegatedProps = reactiveOmit(props, "class")
const forwarded = useForwardPropsEmits(delegatedProps, emits)
const reducedMotion = useReducedMotion()
</script>

<template>
  <CheckboxRoot
    data-slot="checkbox"
    v-bind="forwarded"
    as-child
  >
    <button
      v-smooth-corner
      type="button"
      :class="cn(
        'peer border-input bg-background data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground data-[state=checked]:border-primary focus-visible:border-ring focus-visible:ring-ring/50 size-4 shrink-0 rounded-(--kg-radius-indicator) border shadow-xs outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50',
        props.class,
      )"
    >
      <CheckboxIndicator as-child>
        <motion.span
          :initial="reducedMotion ? false : { opacity: 0 }"
          :animate="{ opacity: 1 }"
          :transition="reducedMotion ? { duration: 0 } : { duration: motionTokens.duration.micro, ease: motionTokens.easing.out }"
          class="grid place-content-center text-current"
        >
          <Check class="size-3.5" />
        </motion.span>
      </CheckboxIndicator>
    </button>
  </CheckboxRoot>
</template>
