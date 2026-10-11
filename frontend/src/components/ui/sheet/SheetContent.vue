<script setup lang="ts">
import type { DialogContentEmits, DialogContentProps } from "reka-ui"
import type { HTMLAttributes } from "vue"
import { X } from "@/components/icons/lucide-motion-adapter"
import { reactiveOmit } from "@vueuse/core"
import {
  DialogClose,
  DialogContent,
  DialogPortal,
  useForwardPropsEmits,
} from "reka-ui"
import { cn } from "@/lib/utils"
import { vSmoothCorner } from "@/directives/smoothCorner"
import SheetOverlay from "./SheetOverlay.vue"
import MotionSurface from "@/components/motion/MotionSurface.vue"

interface SheetContentProps extends DialogContentProps {
  class?: HTMLAttributes["class"]
  side?: "top" | "right" | "bottom" | "left"
}

defineOptions({
  inheritAttrs: false,
})

const props = withDefaults(defineProps<SheetContentProps>(), {
  side: "right",
})
const emits = defineEmits<DialogContentEmits>()

const delegatedProps = reactiveOmit(props, "class", "side")

const forwarded = useForwardPropsEmits(delegatedProps, emits)
</script>

<template>
  <DialogPortal>
    <SheetOverlay />
    <DialogContent
      v-smooth-corner
      data-slot="sheet-content"
      :data-side="side"
      :as-child="true"
      :class="cn(
        'bg-background text-foreground fixed z-50 flex flex-col gap-4 shadow-lg',
        side === 'right'
          && 'inset-y-0 right-0 h-full w-3/4 rounded-l-[var(--kg-apple-radius-floating)] border-l border-border sm:max-w-sm',
        side === 'left'
          && 'inset-y-0 left-0 h-full w-3/4 rounded-r-[var(--kg-apple-radius-floating)] border-r border-border sm:max-w-sm',
        side === 'top'
          && 'inset-x-0 top-0 h-auto rounded-b-[var(--kg-apple-radius-floating)] border-b border-border',
        side === 'bottom'
          && 'inset-x-0 bottom-0 h-auto rounded-t-[var(--kg-apple-radius-floating)] border-t border-border',
        props.class)"
      v-bind="{ ...$attrs, ...forwarded }"
    >
      <MotionSurface kind="sheet" :side="side" presence>
        <slot />

        <DialogClose
          data-slot="sheet-close"
          class="ring-offset-background focus:ring-ring data-[state=open]:bg-secondary absolute top-4 right-4 rounded-sm opacity-70 focus:ring-2 focus:ring-offset-2 focus:outline-none disabled:pointer-events-none [[data-slot=sheet-content].app-sheet-panel_&]:top-6 [[data-slot=sheet-content].app-sheet-panel_&]:right-6"
        >
          <X class="size-4" />
          <span class="sr-only">Close</span>
        </DialogClose>
      </MotionSurface>
    </DialogContent>
  </DialogPortal>
</template>
