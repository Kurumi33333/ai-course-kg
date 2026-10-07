<script setup lang="ts">
import type { TooltipContentEmits, TooltipContentProps } from "reka-ui"
import type { HTMLAttributes } from "vue"
import { reactiveOmit } from "@vueuse/core"
import { TooltipArrow, TooltipContent, TooltipPortal, useForwardPropsEmits } from "reka-ui"
import { vSmoothCorner } from "@/directives/smoothCorner"
import { cn } from "@/lib/utils"
import MotionSurface from "@/components/motion/MotionSurface.vue"

defineOptions({
  inheritAttrs: false,
})

const props = withDefaults(defineProps<TooltipContentProps & { class?: HTMLAttributes["class"] }>(), {
  sideOffset: 4,
})

const emits = defineEmits<TooltipContentEmits>()

const delegatedProps = reactiveOmit(props, "class")
const forwarded = useForwardPropsEmits(delegatedProps, emits)
</script>

<template>
  <TooltipPortal>
    <TooltipContent
      v-smooth-corner
      data-slot="tooltip-content"
      v-bind="{ ...forwarded, ...$attrs }"
      :as-child="true"
      :class="cn('bg-foreground text-background z-50 w-fit rounded-md px-3 py-1.5 text-xs text-balance', props.class)"
    >
      <MotionSurface kind="tooltip" presence>
        <slot />
        <TooltipArrow class="bg-foreground fill-foreground z-50 size-2.5 translate-y-[calc(-50%_-_2px)] rotate-45 rounded-xs" />
      </MotionSurface>
    </TooltipContent>
  </TooltipPortal>
</template>
