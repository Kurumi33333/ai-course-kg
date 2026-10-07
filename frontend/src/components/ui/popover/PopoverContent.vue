<script setup lang="ts">
import type { PopoverContentEmits, PopoverContentProps } from "reka-ui"
import type { HTMLAttributes } from "vue"
import { reactiveOmit } from "@vueuse/core"
import {
  PopoverContent,
  PopoverPortal,
  useForwardPropsEmits,
} from "reka-ui"
import { cn } from "@/lib/utils"
import { vSmoothCorner } from "@/directives/smoothCorner"
import MotionSurface from "@/components/motion/MotionSurface.vue"

defineOptions({
  inheritAttrs: false,
})

const props = withDefaults(
  defineProps<PopoverContentProps & { class?: HTMLAttributes["class"] }>(),
  {
    align: "center",
    sideOffset: 4,
  },
)
const emits = defineEmits<PopoverContentEmits>()

const delegatedProps = reactiveOmit(props, "class")

const forwarded = useForwardPropsEmits(delegatedProps, emits)
</script>

<template>
  <PopoverPortal>
    <PopoverContent
      v-smooth-corner
      data-slot="popover-content"
      v-bind="{ ...$attrs, ...forwarded }"
      :as-child="true"
      :class="
        cn(
          'bg-popover text-popover-foreground z-50 w-72 max-w-(--reka-popover-content-available-width) rounded-(--kg-apple-radius-floating) border p-4 shadow-md origin-(--reka-popover-content-transform-origin) outline-hidden',
          props.class,
        )
      "
    >
      <MotionSurface kind="menu" presence>
        <slot />
      </MotionSurface>
    </PopoverContent>
  </PopoverPortal>
</template>
