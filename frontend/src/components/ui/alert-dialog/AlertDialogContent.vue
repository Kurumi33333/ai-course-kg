<script setup lang="ts">
import type { AlertDialogContentEmits, AlertDialogContentProps } from "reka-ui"
import type { HTMLAttributes } from "vue"
import { reactiveOmit } from "@vueuse/core"
import {
  AlertDialogContent,
  AlertDialogOverlay,
  AlertDialogPortal,
  useForwardPropsEmits,
} from "reka-ui"
import { cn } from "@/lib/utils"
import { vSmoothCorner } from "@/directives/smoothCorner"
import MotionSurface from "@/components/motion/MotionSurface.vue"

defineOptions({
  inheritAttrs: false,
})

const props = defineProps<AlertDialogContentProps & { class?: HTMLAttributes["class"] }>()
const emits = defineEmits<AlertDialogContentEmits>()

const delegatedProps = reactiveOmit(props, "class")

const forwarded = useForwardPropsEmits(delegatedProps, emits)
</script>

<template>
  <AlertDialogPortal>
    <AlertDialogOverlay
      data-slot="alert-dialog-overlay"
      :as-child="true"
      class="fixed inset-0 z-50 bg-black/75"
    >
      <MotionSurface kind="overlay" presence />
    </AlertDialogOverlay>
    <AlertDialogContent
      v-smooth-corner
      data-slot="alert-dialog-content"
      v-bind="{ ...$attrs, ...forwarded }"
      :as-child="true"
      :class="
        cn(
          'bg-background fixed top-[50%] left-[50%] z-50 grid w-full max-w-[calc(100%-2rem)] translate-x-[-50%] translate-y-[-50%] gap-4 rounded-lg border p-6 shadow-lg sm:max-w-lg',
          props.class,
        )
      "
    >
      <MotionSurface kind="modal" presence>
        <slot />
      </MotionSurface>
    </AlertDialogContent>
  </AlertDialogPortal>
</template>
