<script setup lang="ts">
import type { DialogContentEmits, DialogContentProps } from "reka-ui"
import type { HTMLAttributes } from "vue"
import { X } from "@/components/icons/lucide-motion-adapter"
import { reactiveOmit } from "@vueuse/core"
import {
  DialogClose,
  DialogContent,
  DialogOverlay,
  DialogPortal,
  useForwardPropsEmits,
} from "reka-ui"
import { cn } from "@/lib/utils"
import { vSmoothCorner } from "@/directives/smoothCorner"
import MotionSurface from "@/components/motion/MotionSurface.vue"

defineOptions({
  inheritAttrs: false,
})

const props = withDefaults(
  defineProps<DialogContentProps & { class?: HTMLAttributes["class"]; showCloseButton?: boolean }>(),
  {
    showCloseButton: true,
  },
)
const emits = defineEmits<DialogContentEmits>()

const delegatedProps = reactiveOmit(props, "class", "showCloseButton")

const forwarded = useForwardPropsEmits(delegatedProps, emits)
</script>

<template>
  <DialogPortal>
    <DialogOverlay
      data-slot="dialog-overlay"
      :as-child="true"
      class="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/75"
    >
      <MotionSurface kind="overlay" presence>
        <DialogContent
          v-smooth-corner
          data-slot="dialog-content"
          :as-child="true"
          :class="
            cn(
              'relative z-50 grid w-full max-w-lg my-8 gap-4 border border-border bg-background p-6 shadow-lg sm:rounded-lg md:w-full',
              props.class,
            )
          "
          v-bind="{ ...$attrs, ...forwarded }"
          @pointer-down-outside="(event) => {
            const originalEvent = event.detail.originalEvent;
            const target = originalEvent.target as HTMLElement;
            if (originalEvent.offsetX > target.clientWidth || originalEvent.offsetY > target.clientHeight) {
              event.preventDefault();
            }
          }"
        >
          <MotionSurface kind="modal" presence>
            <slot />

            <DialogClose
              v-if="showCloseButton"
              class="absolute top-6 right-6 p-0.5 rounded-md"
            >
              <X class="w-4 h-4" />
              <span class="sr-only">Close</span>
            </DialogClose>
          </MotionSurface>
        </DialogContent>
      </MotionSurface>
    </DialogOverlay>
  </DialogPortal>
</template>
